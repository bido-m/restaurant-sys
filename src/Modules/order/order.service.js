import { Op } from "sequelize";
import { sequelize } from "../../DB/connection.js";
import { orderModel } from "../../DB/Models/order.model.js";
import { orderDetailsModel } from "../../DB/Models/orderDetails.model.js";
import { orderDetailAdditionModel } from "../../DB/Models/orderDetailAddition.model.js";
import { branchModel } from "../../DB/Models/branch.model.js";
import { deliveryZoneModel } from "../../DB/Models/deliveryZone.model.js";
import { AppError } from "../../utils/AppError.js";
import { parsePagination } from "../../utils/branchAccess.js";
import { nextPrefixedCode, normalizePrefixedCode } from "../../utils/trackingCode.js";
import { emitInboxEvent } from "../../utils/realtime.js";
import { findOrCreateService, updateVipService } from "../customers/customer.service.js";
import { prepareOrderCalculation, previewOrderService } from "./order.pricing.service.js";
import { addOrderPaymentsService, cancelOrderByStaffService, refundOrderService } from "./order.payment.service.js";

const insertOrderDetailsGraph = async (orderId, preparedItems, transaction) => {
  for (const item of preparedItems) {
    const orderDetail = await orderDetailsModel.create(
      {
        order_id: orderId,
        product_id: item.product_id,
        product_size_id: item.product_size_id,
        discount_id: item.discount_id,
        product_name: item.product_name,
        size_name: item.size_name,
        product_price: item.product_price,
        quantity: item.quantity,
        total_price: item.total_price,
        has_discount: item.has_discount,
        kitchen_station_id: item.kitchen_station_id,
        notes: item.notes,
      },
      { transaction },
    );

    if (item.additions.length) {
      const additionsToInsert = item.additions.map((add) => ({
        order_detail_id: orderDetail.id,
        ...add,
      }));

      await orderDetailAdditionModel.bulkCreate(additionsToInsert, {
        transaction,
      });
    }
  }
};

export const createOrderService = async (orderPayload) => {
  const {
    branch_id,
    order_type,
    source = "web",
    full_name,
    phone,
    reserve_phone,
    address_details,
    delivery_zone_id,
    kitchen_notes,
  } = orderPayload;

  const transaction = await sequelize.transaction();
  try {
    const calc = await prepareOrderCalculation(orderPayload, transaction);
    const tracking_code = await nextPrefixedCode("order_tracking_seq", "ORD-", {
      transaction,
    });
    const customer = await findOrCreateService(
      { full_name, phone },
      transaction,
    );

    const order = await orderModel.create(
      {
        tracking_code,
        customer_id: customer.id,
        branch_id,
        order_type,
        source,
        full_name,
        phone,
        reserve_phone,
        address_details: order_type === "delivery" ? address_details : null,
        delivery_zone_id: order_type === "delivery" ? delivery_zone_id : null,
        kitchen_notes,
        order_status: "received",
        subtotal: calc.subtotal.toFixed(2),
        discount_amount: calc.discount_amount.toFixed(2),
        delivery_fee: calc.delivery_fee.toFixed(2),
        total_amount: calc.total_amount.toFixed(2),
      },
      { transaction },
    );

    await insertOrderDetailsGraph(order.id, calc.preparedItems, transaction);
    await updateVipService(customer.id, transaction);

    await transaction.commit();
    void emitInboxEvent(
      "order_created",
      { order_id: order.id, tracking_code: order.tracking_code, branch_id: order.branch_id },
      `branch-${order.branch_id}`,
    );
    return order;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

export const getAllOrdersService = async ({ user, query }) => {
  const { status, order_type, source, branch_id, phone, tracking_code, kitchen_station_id } = query;
  const { limit, offset } = parsePagination(query);
  const where = {};

  if (user.role !== "owner") {
    where.branch_id = user.branch_id;
  } else if (branch_id) {
    where.branch_id = branch_id;
  }
  if (status) where.order_status = status;
  if (order_type) where.order_type = order_type;
  if (source) where.source = source;
  if (phone) where.phone = String(phone).trim();
  if (tracking_code) {
    where.tracking_code = normalizePrefixedCode(tracking_code, "ORD-");
  }

  return await orderModel.findAndCountAll({
    where,
    distinct: true,
    ...(kitchen_station_id && {
      include: [
        {
          model: orderDetailsModel,
          as: "items",
          where: { kitchen_station_id },
          required: true,
          include: [{ model: orderDetailAdditionModel, as: "additions" }],
        },
      ],
  }),
  order: [["createdAt", "DESC"]],
  ...(limit !== undefined && { limit, offset }),
});
};

export const getOneOrderService = async ({ id, user }) => {
  const order = await orderModel.findByPk(id, {
    include: [
      {
        model: orderDetailsModel,
        as: "items",
        include: [
          {
            model: orderDetailAdditionModel,
            as: "additions",
          },
        ],
      },
    ],
  });
  if (!order) throw new AppError(404, "Order Not Found!");
  if (user.role !== "owner" && user.branch_id !== order.branch_id) {
    throw new AppError(403, "You are not authorized to view this order!");
  }
  return order;
};

/**
 * Tracks an order by readable tracking_code + phone (enforced for customers).
 * Admins/branch_managers can look up by tracking_code alone within their branch scope.
 */
export const trackOrderService = async ({ tracking_code, phone, user } = {}) => {
  const code = normalizePrefixedCode(tracking_code, "ORD-");
  const cleanPhone = phone ? String(phone).trim() : "";

  if (!user) {
    if (!code || !cleanPhone) {
      throw new AppError(400, "يرجى إدخال كود الطلب ورقم الهاتف المسجل للتحقق");
    }
  } else if (!code && !cleanPhone) {
    throw new AppError(400, "يرجى إدخال كود الطلب أو رقم الهاتف");
  }

  const where = {};
  if (code) where.tracking_code = code;
  if (cleanPhone) where.phone = cleanPhone;
  if (user && user.role !== "owner") {
    where.branch_id = user.branch_id;
  }

  const order = await orderModel.findOne({
    where,
    include: [
      { model: branchModel, as: "branch", attributes: ["id", "name", "phone"] },
      {
        model: deliveryZoneModel,
        as: "deliveryZone",
        attributes: ["id", "name", "delivery_time"],
      },
      {
        model: orderDetailsModel,
        as: "items",
        include: [{ model: orderDetailAdditionModel, as: "additions" }],
      },
    ],
    order: [["createdAt", "DESC"]],
  });

  if (!order) {
    throw new AppError(
      404,
      !user
        ? "لا يوجد طلب مطابق لهذا الكود ورقم الهاتف"
        : "الطلب غير موجود",
    );
  }

  return order;
};

/**
 * Allows a verified customer (tracking_code + phone) to cancel ONLY before kitchen prep starts.
 */
export const cancelOrderByCustomerService = async ({
  tracking_code,
  phone,
} = {}) => {
  const code = normalizePrefixedCode(tracking_code, "ORD-");
  const cleanPhone = phone ? String(phone).trim() : "";

  if (!code || !cleanPhone) {
    throw new AppError(400, "يرجى إدخال كود الطلب ورقم الهاتف المسجل لإلغاء الطلب");
  }

  const order = await orderModel.findOne({
    where: { tracking_code: code, phone: cleanPhone },
  });

  if (!order) {
    throw new AppError(404, "لا يوجد طلب مطابق لهذا الكود ورقم الهاتف");
  }

  if (order.order_status !== "received") {
    throw new AppError(
      400,
      `لا يمكن إلغاء الطلب تلقائياً لأن حالته الحالية "${order.order_status}"، يمكنك التواصل مع خدمة العملاء للمساعدة`,
    );
  }

  order.order_status = "cancelled";
  await order.save();
  return order;
};

export const updateOrderStatusService = async ({ id, status, user }) => {
  const validStatuses = [
    "received",
    "in preparation",
    "out for delivery",
    "delivered",
    "ready",
    "completed",
    "cancelled",
  ];
  if (!validStatuses.includes(status)) {
    throw new AppError(400, "Invalid order status!");
  }
  const order = await orderModel.findByPk(id);
  if (!order) throw new AppError(404, "Order Not Found!");
  if (user.role !== "owner" && user.branch_id !== order.branch_id) {
    throw new AppError(403, "You are not authorized to update this order!");
  }
  if (["delivered", "completed", "cancelled"].includes(order.order_status)) {
    throw new AppError(
      400,
      `Cannot change status of an already ${order.order_status} order!`,
    );
  }
  order.order_status = status;
  await order.save();
  void emitInboxEvent(
    "order_status_updated",
    { order_id: order.id, tracking_code: order.tracking_code, status: order.order_status },
    `branch-${order.branch_id}`,
  );
  return order;
};

export const updatePaymentStatusService = async ({ id, status, user }) => {
  const validStatuses = ["unpaid", "partial", "paid", "refunded"];
  if (!validStatuses.includes(status)) {
    throw new AppError(400, "حالة الدفع غير صالحة");
  }
  const order = await orderModel.findByPk(id);
  if (!order) throw new AppError(404, "الطلب غير موجود");
  if (user.role !== "owner" && user.branch_id !== order.branch_id) {
    throw new AppError(403, "غير مصرح لك بتعديل هذا الطلب");
  }
  order.payment_status = status;
  await order.save();
  return order;
};

/**
 * Updates an existing order in-place (preserving tracking_code) while status is still 'received'.
 * Supports partial metadata/address edits or full item recalculation inside one DB transaction.
 */
export const updateOrderService = async ({
  tracking_code,
  order_id,
  phone,
  user = null,
  full_name,
  reserve_phone,
  branch_id,
  order_type,
  delivery_zone_id,
  address_details,
  kitchen_notes,
  items,
} = {}) => {
  const code = normalizePrefixedCode(tracking_code, "ORD-");
  const cleanPhone = phone ? String(phone).trim() : "";

  if (!user) {
    if (!code || !cleanPhone) {
      throw new AppError(400, "يرجى إدخال كود الطلب ورقم الهاتف المسجل لتعديل الطلب");
    }
  } else if (!code && !order_id) {
    throw new AppError(400, "يرجى تحديد كود الطلب أو معرّفه");
  }

  const where = {};
  if (order_id && user) {
    where.id = order_id;
  } else if (code) {
    where.tracking_code = code;
  }
  if (!user) {
    where.phone = cleanPhone;
  }
  if (user && user.role !== "owner") {
    where.branch_id = user.branch_id;
  }

  const transaction = await sequelize.transaction();
  try {
    const order = await orderModel.findOne({
      where,
      include: [{ model: orderDetailsModel, as: "items", attributes: ["id"] }],
      transaction,
    });

    if (!order) {
      throw new AppError(
        404,
        !user
          ? "لا يوجد طلب مطابق لهذا الكود ورقم الهاتف"
          : "الطلب غير موجود",
      );
    }

    if (order.order_status !== "received") {
      throw new AppError(
        400,
        `لا يمكن تعديل الطلب لأن حالته الحالية "${order.order_status}"، يمكنك التواصل مع خدمة العملاء للمساعدة`,
      );
    }

    const nextBranchId = branch_id || order.branch_id;
    const nextOrderType = order_type || order.order_type;
    const nextDeliveryZoneId =
      nextOrderType === "delivery"
        ? delivery_zone_id !== undefined
          ? delivery_zone_id || null
          : order.delivery_zone_id
        : null;
    const nextAddress =
      nextOrderType === "delivery"
        ? address_details !== undefined
          ? (address_details && String(address_details).trim()) || null
          : order.address_details
        : null;

    if (branch_id && branch_id !== order.branch_id && !Array.isArray(items)) {
      throw new AppError(
        400,
        "عند تغيير الفرع يجب إرسال قائمة الأصناف الخاصة بالفرع الجديد",
      );
    }

    if (nextOrderType === "delivery") {
      if (!nextDeliveryZoneId) {
        throw new AppError(400, "يرجى تحديد منطقة التوصيل لطلبات الدليفري");
      }
      if (!nextAddress || nextAddress.length < 5) {
        throw new AppError(400, "يرجى إدخال عنوان التوصيل بالتفصيل (5 أحرف على الأقل)");
      }
    }

    let nextSubtotal = Number(order.subtotal);
    let nextDiscount = Number(order.discount_amount);
    let nextDeliveryFee = Number(order.delivery_fee);
    let nextTotal = Number(order.total_amount);

    if (Array.isArray(items)) {
      const calc = await prepareOrderCalculation(
        {
          branch_id: nextBranchId,
          order_type: nextOrderType,
          delivery_zone_id: nextDeliveryZoneId,
          address_details: nextAddress,
          items,
        },
        transaction,
      );

      const oldDetailIds = (order.items || []).map((d) => d.id);
      if (oldDetailIds.length > 0) {
        await orderDetailAdditionModel.destroy({
          where: { order_detail_id: oldDetailIds },
          transaction,
        });
        await orderDetailsModel.destroy({
          where: { id: oldDetailIds },
          transaction,
        });
      }

      await insertOrderDetailsGraph(order.id, calc.preparedItems, transaction);
      nextSubtotal = calc.subtotal;
      nextDiscount = calc.discount_amount;
      nextDeliveryFee = calc.delivery_fee;
      nextTotal = calc.total_amount;
    } else if (order_type !== undefined || delivery_zone_id !== undefined) {
      if (nextOrderType === "pickup") {
        nextDeliveryFee = 0;
      } else {
        const zone = await deliveryZoneModel.findOne({
          where: { id: nextDeliveryZoneId, branch_id: nextBranchId, is_available: true },
          transaction,
        });
        if (!zone) {
          throw new AppError(400, "منطقة التوصيل المختارة غير متاحة لهذا الفرع");
        }
        nextDeliveryFee = Number(zone.price);
      }
      nextTotal = Math.max(
        0,
        Number((nextSubtotal - nextDiscount + nextDeliveryFee).toFixed(2)),
      );
    }

    order.set({
      branch_id: nextBranchId,
      order_type: nextOrderType,
      delivery_zone_id: nextDeliveryZoneId,
      address_details: nextAddress,
      ...(full_name !== undefined && { full_name: String(full_name).trim() }),
      ...(reserve_phone !== undefined && { reserve_phone: reserve_phone || null }),
      ...(kitchen_notes !== undefined && { kitchen_notes: kitchen_notes || null }),
      subtotal: nextSubtotal.toFixed(2),
      discount_amount: nextDiscount.toFixed(2),
      delivery_fee: nextDeliveryFee.toFixed(2),
      total_amount: nextTotal.toFixed(2),
    });

    await order.save({ transaction });
    await transaction.commit();

    return await trackOrderService({
      tracking_code: order.tracking_code,
      ...(user ? { user } : { phone: order.phone }),
    });
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

export const updateOrderItemStatusService = async ({ id, itemId, item_status, user }) => {
  const valid = ["pending", "preparing", "ready"];
  if (!valid.includes(item_status)) {
    throw new AppError(400, "حالة الصنف غير صالحة");
  }

  const order = await orderModel.findByPk(id);
  if (!order) throw new AppError(404, "الطلب غير موجود");
  if (user.role !== "owner" && user.branch_id !== order.branch_id) {
    throw new AppError(403, "غير مصرح لك بتعديل هذا الطلب");
  }

  const item = await orderDetailsModel.findOne({ where: { id: itemId, order_id: id } });
  if (!item) throw new AppError(404, "الصنف غير موجود في هذا الطلب");

  item.item_status = item_status;
  await item.save();

  void emitInboxEvent(
    "order_item_updated",
    { order_id: id, item_id: itemId, item_status, kitchen_station_id: item.kitchen_station_id },
    `branch-${order.branch_id}`,
  );

  const notReadyCount = await orderDetailsModel.count({
    where: { order_id: id, item_status: { [Op.ne]: "ready" } },
  });

  if (notReadyCount === 0 && order.order_status !== "ready") {
    order.order_status = "ready";
    await order.save();

    void emitInboxEvent(
      "order_status_updated",
      { order_id: order.id, tracking_code: order.tracking_code, status: "ready" },
      `branch-${order.branch_id}`,
    );
  }

  return { item, order_status: order.order_status };
};

export { previewOrderService, addOrderPaymentsService, cancelOrderByStaffService, refundOrderService };
