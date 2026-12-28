import { Op } from "sequelize";
import { customerModel } from "../../DB/Models/customer.model.js";
import { orderModel } from "../../DB/Models/order.model.js";
import { AppError } from "../../utils/AppError.js";
import { parsePagination } from "../../utils/branchAccess.js";

const VIP_MONTHLY_ORDER_THRESHOLD = 5;

const getCurrentMonthStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
};

export const updateVipService = async (
  customerId,
  transaction = null,
) => {
  const monthlyOrdersCount = await orderModel.count({
    where: {
      customer_id: customerId,
      order_status: { [Op.ne]: "cancelled" },
      createdAt: { [Op.gte]: getCurrentMonthStart() },
    },
    ...(transaction && { transaction }),
  });

  const isVip = monthlyOrdersCount >= VIP_MONTHLY_ORDER_THRESHOLD;

  await customerModel.update(
    { is_vip: isVip },
    {
      where: { id: customerId },
      ...(transaction && { transaction }),
    },
  );

  return isVip;
};

export const updateAllVipService = async () => {
  const orders = await orderModel.findAll({
    where: {
      customer_id: { [Op.ne]: null },
      order_status: { [Op.ne]: "cancelled" },
      createdAt: { [Op.gte]: getCurrentMonthStart() },
    },
    attributes: ["customer_id"],
  });

  const counts = new Map();
  for (const order of orders) {
    counts.set(order.customer_id, (counts.get(order.customer_id) || 0) + 1);
  }

  const vipIds = [];
  for (const [customerId, count] of counts.entries()) {
    if (count >= VIP_MONTHLY_ORDER_THRESHOLD) {
      vipIds.push(customerId);
    }
  }

  if (vipIds.length > 0) {
    await customerModel.update(
      { is_vip: true },
      { where: { id: { [Op.in]: vipIds }, is_vip: false } },
    );
    await customerModel.update(
      { is_vip: false },
      { where: { id: { [Op.notIn]: vipIds }, is_vip: true } },
    );
  } else {
    await customerModel.update(
      { is_vip: false },
      { where: { is_vip: true } },
    );
  }
};

export const getAllService = async (query) => {
  await updateAllVipService();
  const { limit, offset } = parsePagination(query);
  return customerModel.findAndCountAll({
    order: [["createdAt", "DESC"]],
    ...(limit !== undefined && { limit, offset }),
  });
};

export const getAllVipService = async (query) => {
  await updateAllVipService();
  const { limit, offset } = parsePagination(query);
  return customerModel.findAndCountAll({
    where: {
      is_vip: true,
    },
    order: [["createdAt", "DESC"]],
    ...(limit !== undefined && { limit, offset }),
  });
};

export const getOneService = async (id) => {
  const data = await customerModel.findByPk(id);
  if (!data) {
    throw new AppError(404, "Customer Not Found");
  }
  return data;
};

export const findOrCreateService = async (
  { full_name, phone },
  transaction = null,
) => {
  const [customer] = await customerModel.findOrCreate({
    where: { phone },
    defaults: { full_name, phone },
    ...(transaction && { transaction }),
  });

  if (full_name && customer.full_name !== full_name) {
    await customer.update(
      { full_name },
      { ...(transaction && { transaction }) },
    );
  }

  return customer;
};

export const updateService = async (id, payload) => {
  const customer = await getOneService(id);
  await customer.update(payload);
  return customer;
};
