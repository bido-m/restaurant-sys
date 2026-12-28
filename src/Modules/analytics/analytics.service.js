import { Op } from "sequelize";
import { orderModel } from "../../DB/Models/order.model.js";
import { orderDetailsModel } from "../../DB/Models/orderDetails.model.js";
import { customerModel } from "../../DB/Models/customer.model.js";
import { complaintModel } from "../../DB/Models/complaint.model.js";
import { conversationModel } from "../../DB/Models/conversation.model.js";

const getStartDate = (range = "week") => {
  const start = new Date();
  if (range === "day") {
    start.setHours(0, 0, 0, 0);
  } else if (range === "month") {
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
  } else {
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
  }
  return start;
};

const getBranchFilter = (user, queryBranchId) => {
  if (user.role === "branch_manager") return { branch_id: user.branch_id };
  if (queryBranchId) return { branch_id: queryBranchId };
  return {};
};

export const getOverviewService = async (user, query) => {
    const start = getStartDate(query.range);
    const branchWhere = getBranchFilter(user, query.branch_id);

    const orders = await orderModel.findAll({
      where: {
        ...branchWhere,
        order_status: { [Op.ne]: "cancelled" },
        createdAt: { [Op.gte]: start },
      },
      attributes: ["total_amount", "delivery_fee"],
    });

    const total_orders = orders.length;
    const total_revenue = orders.reduce((s, o) => s + Number(o.total_amount), 0);
    const total_delivery_fee = orders.reduce((s, o) => s + Number(o.delivery_fee), 0);
    const avg_order_value = total_orders ? Number((total_revenue / total_orders).toFixed(2)) : 0;

    const [total_customers, total_complaints, total_conversations] = await Promise.all([
      customerModel.count({ where: { createdAt: { [Op.gte]: start } } }),
      complaintModel.count({ where: { ...branchWhere, createdAt: { [Op.gte]: start } } }),
      conversationModel.count({ where: { createdAt: { [Op.gte]: start } } }),
    ]);

    return {
        range: query.range || "week",
        total_revenue: Number(total_revenue.toFixed(2)),
        total_orders,
        avg_order_value,
        total_delivery_fee: Number(total_delivery_fee.toFixed(2)),
        total_customers,
        total_complaints,
        total_conversations,
    };
};

export const getRevenueChartService = async (user, query) => {
    const range = query.range || "week";
    const start = getStartDate(range);
    const branchWhere = getBranchFilter(user, query.branch_id);

    const orders = await orderModel.findAll({
      where: {
        ...branchWhere,
        order_status: { [Op.ne]: "cancelled" },
        createdAt: { [Op.gte]: start },
      },
      attributes: ["total_amount", "createdAt"],
      order: [["createdAt", "ASC"]],
    });

    const grouped = {};
    for (const o of orders) {
      const d = new Date(o.createdAt);
      const label =
        range === "day"
          ? `${String(d.getHours()).padStart(2, "0")}:00`
          : d.toISOString().slice(0, 10); // YYYY-MM-DD

      if (!grouped[label]) grouped[label] = { label, revenue: 0, orders: 0 };
      grouped[label].revenue += Number(o.total_amount);
      grouped[label].orders += 1;
    }

    const data = Object.values(grouped).map((row) => ({
      ...row,
      revenue: Number(row.revenue.toFixed(2)),
    }));

    return data;
};

export const getOrdersChartService = async (user, query) => {
    const range = query.range || "week";
    const start = getStartDate(range);
    const branchWhere = getBranchFilter(user, query.branch_id);

    const orders = await orderModel.findAll({
      where: {
        ...branchWhere,
        createdAt: { [Op.gte]: start },
      },
      attributes: ["order_status", "createdAt"],
      order: [["createdAt", "ASC"]],
    });

    const grouped = {};
    for (const o of orders) {
      const d = new Date(o.createdAt);
      const label =
        range === "day"
          ? `${String(d.getHours()).padStart(2, "0")}:00`
          : d.toISOString().slice(0, 10);

      if (!grouped[label]) {
        grouped[label] = { label, orders: 0, completed: 0, cancelled: 0 };
      }
      grouped[label].orders += 1;
      if (o.order_status === "cancelled") {
        grouped[label].cancelled += 1;
      } else if (o.order_status === "completed" || o.order_status === "delivered") {
        grouped[label].completed += 1;
      }
    }

    const data = Object.values(grouped);
    return data;
};

export const getTopProductsService = async (user, query) => {
    const start = getStartDate(query.range);
    const limit = Math.min(20, Number(query.limit) || 5);
    const branchWhere = getBranchFilter(user, query.branch_id);

    const items = await orderDetailsModel.findAll({
      attributes: ["product_id", "product_name", "quantity", "total_price"],
      include: [
        {
          model: orderModel,
          as: "order",
          attributes: [],
          required: true,
          where: {
            ...branchWhere,
            order_status: { [Op.ne]: "cancelled" },
            createdAt: { [Op.gte]: start },
          },
        },
      ],
    });

    const map = {};
    for (const item of items) {
      const key = item.product_id;
      if (!map[key]) {
        map[key] = { product_id: key, product_name: item.product_name, quantity: 0, revenue: 0 };
      }
      map[key].quantity += Number(item.quantity);
      map[key].revenue += Number(item.total_price);
    }

    const data = Object.values(map)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, limit)
      .map((p) => ({ ...p, revenue: Number(p.revenue.toFixed(2)) }));

    return data;
};

export const getRecentActivitiesService = async (user, query) => {
    const limit = Math.min(30, Number(query.limit) || 10);
    const branchWhere = getBranchFilter(user, query.branch_id);

    const [orders, complaints] = await Promise.all([
      orderModel.findAll({
        where: branchWhere,
        attributes: ["id", "tracking_code", "full_name", "order_status", "total_amount", "createdAt"],
        order: [["createdAt", "DESC"]],
        limit,
      }),
      complaintModel.findAll({
        where: branchWhere,
        attributes: ["id", "ticket_code", "customer_name", "status", "category", "createdAt"],
        order: [["createdAt", "DESC"]],
        limit,
      }),
    ]);

    const activities = [
      ...orders.map((o) => ({
        type: "order",
        id: o.id,
        code: o.tracking_code,
        title: `طلب ${o.tracking_code} - ${o.full_name}`,
        status: o.order_status,
        amount: Number(o.total_amount),
        createdAt: o.createdAt,
      })),
      ...complaints.map((c) => ({
        type: "complaint",
        id: c.id,
        code: c.ticket_code,
        title: `شكوى ${c.ticket_code} - ${c.customer_name}`,
        status: c.status,
        category: c.category,
        createdAt: c.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);

    return activities;
};
