import { Op } from "sequelize";
import { orderModel } from "../../DB/Models/order.model.js";
import { customerModel } from "../../DB/Models/customer.model.js";
import { orderDetailsModel } from "../../DB/Models/orderDetails.model.js";
import { orderDetailAdditionModel } from "../../DB/Models/orderDetailAddition.model.js";
import { deliveryZoneModel } from "../../DB/Models/deliveryZone.model.js";
import { parsePagination } from "../../utils/branchAccess.js";

export const getSales = async ({ user, query = {} }) => {
  const { branch_id, from, to, search, order_type, source } = query;
  const { limit, offset } = parsePagination(query);

  const where = {
    order_status: "completed",
    payment_status: "paid",
  };

  if (user.role === "branch_manager") where.branch_id = user.branch_id;
  else if (branch_id) where.branch_id = branch_id;

  if (order_type) where.order_type = order_type;
  if (source) where.source = source;

  if (from && to) {
    where.createdAt = { [Op.between]: [new Date(from), new Date(`${to}T23:59:59.999Z`)] };
  } else if (from) {
    where.createdAt = { [Op.gte]: new Date(from) };
  } else if (to) {
    where.createdAt = { [Op.lte]: new Date(`${to}T23:59:59.999Z`) };
  }

  if (search) {
    where[Op.or] = [
      { full_name: { [Op.iLike]: `%${search}%` } },
      { phone: { [Op.iLike]: `%${search}%` } },
      { tracking_code: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const { count, rows } = await orderModel.findAndCountAll({
    where,
    distinct: true,
    include: [
      { model: customerModel, as: "customer", attributes: ["id", "full_name", "phone"] },
      { model: deliveryZoneModel, as: "deliveryZone", attributes: ["id", "name", "price"] },
      {
        model: orderDetailsModel,
        as: "items",
        include: [{ model: orderDetailAdditionModel, as: "additions" }],
      },
    ],
    order: [["createdAt", "DESC"]],
    ...(limit !== undefined && { limit, offset }),
  });


  const [total_sales, total_delivery_fee, total_discounts] = await Promise.all([
    orderModel.sum("total_amount", { where }),
    orderModel.sum("delivery_fee", { where }),
    orderModel.sum("discount_amount", { where }),
  ]);

  return {
    count,
    rows,
    summary: {
      total_orders: count,
      total_sales: Number(total_sales || 0),
      total_delivery_fee: Number(total_delivery_fee || 0),
      total_discounts: Number(total_discounts || 0),
    },
  };
};