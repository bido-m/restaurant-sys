import { Op } from "sequelize";
import { branchModel } from "../../DB/Models/branch.model.js";
import { deliveryZoneModel } from "../../DB/Models/deliveryZone.model.js";
import { productModel } from "../../DB/Models/product.model.js";
import { categoryModel } from "../../DB/Models/category.model.js";
import { productSizeModel } from "../../DB/Models/productSize.model.js";
import { sizeModel } from "../../DB/Models/size.model.js";
import { productAdditionModel } from "../../DB/Models/productAddition.model.js";
import { additionModel } from "../../DB/Models/addition.model.js";
import { discountModel } from "../../DB/Models/discount.model.js";
import { AppError } from "../../utils/AppError.js";
import { buildActiveDiscountWhere, calculateDiscountAmount } from "../../utils/discountHelpers.js";

const isDiscountCurrentlyValid = (discount, now) => {
  if (!discount || !discount.is_active) return false;
  if (discount.starts_at && new Date(discount.starts_at) > now) return false;
  if (discount.ends_at && new Date(discount.ends_at) < now) return false;
  return true;
};

const resolveItemAdditions = async (
  additions = [],
  product,
  transaction,
) => {
  let perUnitAdditionsTotal = 0;
  const verifiedAdditions = [];

  for (const add of additions) {
    const productAddition = await productAdditionModel.findOne({
      where: { product_id: product.id, addition_id: add.addition_id },
      include: [{ model: additionModel, as: "addition" }],
      ...(transaction && { transaction }),
    });

    if (!productAddition || !productAddition.addition) {
      throw new AppError(
        400,
        `Addition ${add.addition_id} is not available for product "${product.product_name}"`,
      );
    }
    if (!productAddition.addition.is_available) {
      throw new AppError(
        400,
        `Addition "${productAddition.addition.name}" is currently unavailable`,
      );
    }

    const addPrice = Number(productAddition.price);
    const addQty = Number(add.quantity || 1);
    perUnitAdditionsTotal += addPrice * addQty;

    verifiedAdditions.push({
      addition_id: productAddition.addition.id,
      addition_name: productAddition.addition.name,
      price: addPrice,
      quantity: addQty,
    });
  }

  return { perUnitAdditionsTotal, verifiedAdditions };
};

const resolveItemDiscount = async (item, product, now, transaction) => {
  if (item.discount_id) {
    const requestedDiscount = await discountModel.findByPk(item.discount_id, {
      ...(transaction && { transaction }),
    });
    if (!requestedDiscount) {
      throw new AppError(404, `Discount ${item.discount_id} not found`);
    }

    const matchesProduct = requestedDiscount.product_id === product.id;
    const matchesCategoryOnly =
      requestedDiscount.product_id === null &&
      requestedDiscount.category_id === product.category_id;

    if (!matchesProduct && !matchesCategoryOnly) {
      throw new AppError(
        400,
        `Discount "${requestedDiscount.name}" does not apply to product "${product.product_name}"`,
      );
    }

    return isDiscountCurrentlyValid(requestedDiscount, now)
      ? requestedDiscount
      : null;
  }

  return await discountModel.findOne({
    where: {
      ...buildActiveDiscountWhere(now),
      [Op.or]: [
        { product_id: product.id },
        { category_id: product.category_id, product_id: null },
      ],
    },
    order: [["product_id", "DESC"]],
    ...(transaction && { transaction }),
  });
};

/**
 * Validates branch, delivery zone, item availability, and computes authoritative totals.
 * Shared by both previewOrderService (read-only) and createOrderService (transactional).
 */
export const prepareOrderCalculation = async (orderPayload, transaction = null) => {
  const {
    branch_id,
    order_type,
    address_details,
    delivery_zone_id,
    items,
  } = orderPayload;

  if (!items || !items.length) {
    throw new AppError(400, "Order must contain at least one item!");
  }

  const branch = await branchModel.findByPk(branch_id, {
    ...(transaction && { transaction }),
  });
  if (!branch) throw new AppError(404, "Branch Not Found!");
  if (!branch.accept_order) {
    throw new AppError(400, "This branch is currently not accepting orders!");
  }

  let delivery_fee = 0;
  let deliveryZoneName = null;
  if (order_type === "delivery") {
    if (!delivery_zone_id) {
      throw new AppError(
        400,
        "delivery_zone_id is required for delivery orders!",
      );
    }
    if (!address_details) {
      throw new AppError(
        400,
        "address_details is required for delivery orders!",
      );
    }
    const zone = await deliveryZoneModel.findOne({
      where: { id: delivery_zone_id, branch_id, is_available: true },
      ...(transaction && { transaction }),
    });
    if (!zone) {
      throw new AppError(
        400,
        "Selected delivery zone is invalid or currently unavailable!",
      );
    }
    delivery_fee = Number(zone.price);
    deliveryZoneName = zone.name;
  }

  const now = new Date();
  let subtotal = 0;
  let discount_amount = 0;
  const preparedItems = [];

  for (const item of items) {
    const product = await productModel.findByPk(item.product_id, {
      include: [{ model: categoryModel, as: "category" }],
      ...(transaction && { transaction }),
    });

    if (!product) {
      throw new AppError(404, `Product ${item.product_id} not found`);
    }
    if (!product.is_available) {
      throw new AppError(
        400,
        `Product "${product.product_name}" is currently unavailable`,
      );
    }
    if (product.category?.branch_id !== branch_id) {
      throw new AppError(
        400,
        `Product "${product.product_name}" does not belong to the selected branch`,
      );
    }

    const productSize = await productSizeModel.findOne({
      where: { id: item.product_size_id, product_id: product.id },
      include: [{ model: sizeModel, as: "size" }],
      ...(transaction && { transaction }),
    });

    if (!productSize) {
      throw new AppError(
        400,
        `Invalid product_size_id for product "${product.product_name}"`,
      );
    }
    if (productSize.size && !productSize.size.is_available) {
      throw new AppError(
        400,
        `Selected size "${productSize.size.size_name}" is currently unavailable`,
      );
    }

    const unitPrice = Number(productSize.price);
    const itemQty = Number(item.quantity);
    const { perUnitAdditionsTotal, verifiedAdditions } =
      await resolveItemAdditions(item.additions, product, transaction);

    const lineSubtotal = Number(
      ((unitPrice + perUnitAdditionsTotal) * itemQty).toFixed(2),
    );
    subtotal += lineSubtotal;

    const appliedDiscount = await resolveItemDiscount(
      item,
      product,
      now,
      transaction,
    );
    const lineDiscount = calculateDiscountAmount(appliedDiscount, lineSubtotal);
    discount_amount += lineDiscount;
    const lineTotal = Number((lineSubtotal - lineDiscount).toFixed(2));

    preparedItems.push({
      product_id: product.id,
      product_size_id: productSize.id,
      discount_id: appliedDiscount ? appliedDiscount.id : null,
      discount_name: appliedDiscount ? appliedDiscount.name : null,
      product_name: product.product_name,
      size_name: productSize.size ? productSize.size.size_name : null,
      product_price: unitPrice,
      quantity: itemQty,
      line_subtotal: lineSubtotal,
      line_discount: lineDiscount,
      total_price: lineTotal,
      has_discount: Boolean(appliedDiscount && lineDiscount > 0),
      additions: verifiedAdditions,
      kitchen_station_id: product.category?.kitchen_station_id || null,
      notes: item.notes || null,
    });
  }

  const total_amount = Math.max(0, subtotal - discount_amount + delivery_fee);

  return {
    branch_id,
    branch_name: branch.name,
    delivery_zone_name: deliveryZoneName,
    order_type,
    subtotal: Number(subtotal.toFixed(2)),
    discount_amount: Number(discount_amount.toFixed(2)),
    delivery_fee: Number(delivery_fee.toFixed(2)),
    total_amount: Number(total_amount.toFixed(2)),
    preparedItems,
  };
};

/**
 * Calculates a read-only server quote for an order without persisting anything to DB.
 */
export const previewOrderService = async (orderPayload) => {
  const quote = await prepareOrderCalculation(orderPayload);
  return {
    branch_id: quote.branch_id,
    branch_name: quote.branch_name,
    delivery_zone_name: quote.delivery_zone_name,
    order_type: quote.order_type,
    subtotal: quote.subtotal,
    discount_amount: quote.discount_amount,
    delivery_fee: quote.delivery_fee,
    total_amount: quote.total_amount,
    items: quote.preparedItems.map((i) => ({
      product_name: i.product_name,
      size_name: i.size_name,
      quantity: i.quantity,
      unit_price: i.product_price,
      additions: i.additions.map((a) => ({
        name: a.addition_name,
        price: a.price,
        quantity: a.quantity,
      })),
      discount_applied: i.discount_name,
      line_total: i.total_price,
    })),
  };
};

