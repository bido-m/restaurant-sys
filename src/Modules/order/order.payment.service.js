import { sequelize } from "../../DB/connection.js";
import { orderModel } from "../../DB/Models/order.model.js";
import { orderPaymentModel } from "../../DB/Models/orderPayment.model.js";
import { refundModel } from "../../DB/Models/refund.model.js";
import { cashierShiftModel } from "../../DB/Models/cashierShift.model.js";
import { AppError } from "../../utils/AppError.js";
import { getOneOrderService } from "./order.service.js";

export const addOrderPaymentsService = async ({ id, payments = [], user }) => {
  if (!Array.isArray(payments) || payments.length === 0) {
    throw new AppError(400, "يجب إرسال طريقة دفع واحدة على الأقل");
  }

  const transaction = await sequelize.transaction();
  try {
    const order = await orderModel.findByPk(id, { transaction });
    if (!order) throw new AppError(404, "الطلب غير موجود");
    if (order.order_status === "cancelled") {
      throw new AppError(400, "لا يمكن تحصيل طلب ملغي");
    }
    if (user.role !== "owner" && user.branch_id !== order.branch_id) {
      throw new AppError(403, "غير مصرح لك بالتعامل مع هذا الطلب");
    }

    const openShift = await cashierShiftModel.findOne({
      where: { user_id: user.id, branch_id: order.branch_id, status: "open" },
      transaction,
    });

    const validMethods = ["cash", "card", "wallet", "instapay"];
    for (const p of payments) {
      if (!validMethods.includes(p.method) || Number(p.amount) <= 0) {
        throw new AppError(400, "بيانات الدفع غير صالحة");
      }
      await orderPaymentModel.create(
        {
          order_id: order.id,
          shift_id: openShift?.id || null,
          created_by: user.id,
          method: p.method,
          amount: Number(p.amount),
          reference_number: p.reference_number || null,
        },
        { transaction },
      );
    }

    const allPaid = await orderPaymentModel.sum("amount", {
      where: { order_id: order.id, status: "paid" },
      transaction,
    });

    order.payment_status = Number(allPaid) >= Number(order.total_amount) ? "paid" : "partial";
    if (!order.shift_id && openShift) order.shift_id = openShift.id;
    await order.save({ transaction });

    await transaction.commit();
    return { order_status: order.order_status, payment_status: order.payment_status, paid: Number(allPaid) };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
};

export const cancelOrderByStaffService = async ({ id, reason, user }) => {
  if (!reason) throw new AppError(400, "سبب الإلغاء مطلوب");

  const order = await orderModel.findByPk(id);
  if (!order) throw new AppError(404, "الطلب غير موجود");
  if (uuser.role !== "owner" && user.branch_id !== order.branch_id) {
    throw new AppError(403, "غير مصرح لك بإلغاء هذا الطلب");
  }
  if (order.order_status === "cancelled") {
    throw new AppError(400, "الطلب ملغي بالفعل");
  }

  order.order_status = "cancelled";
  order.cancelled_by = user.id;
  order.cancel_reason = reason;
  order.cancelled_at = new Date();
  await order.save();

  return order;
};

export const refundOrderService = async ({ id, refund_type, amount, method, reason, items, user }) => {
  const validMethods = ["cash", "card", "wallet", "instapay"];
  if (!["full", "partial"].includes(refund_type)) throw new AppError(400, "نوع المرتجع غير صالح");
  if (!validMethods.includes(method)) throw new AppError(400, "طريقة رد المبلغ غير صالحة");
  if (!amount || Number(amount) <= 0 || !reason) throw new AppError(400, "المبلغ والسبب مطلوبين");

  const transaction = await sequelize.transaction();
  try {
    const order = await orderModel.findByPk(id, { transaction });
    if (!order) throw new AppError(404, "الطلب غير موجود");
    if (user.role !== "owner" && user.branch_id !== order.branch_id) {
      throw new AppError(403, "غير مصرح لك بعمل مرتجع لهذا الطلب");
    }

    const totalPaid = Number(
      (await orderPaymentModel.sum("amount", { where: { order_id: id, status: "paid" }, transaction })) || 0,
    );
    const totalRefunded = Number(
      (await refundModel.sum("amount", { where: { order_id: id }, transaction })) || 0,
    );

    if (totalRefunded + Number(amount) > totalPaid) {
      throw new AppError(400, "مبلغ المرتجع أكبر من المبلغ المدفوع المتاح");
    }

    const openShift = await cashierShiftModel.findOne({
      where: { user_id: user.id, branch_id: order.branch_id, status: "open" },
      transaction,
    });

    const refund = await refundModel.create(
      {
        order_id: id,
        shift_id: openShift?.id || null,
        approved_by: user.id,
        refund_type,
        amount: Number(amount),
        method,
        reason,
        items: items || null,
      },
      { transaction },
    );

    if (totalRefunded + Number(amount) >= totalPaid) {
      order.payment_status = "refunded";
      await order.save({ transaction });
    }

    await transaction.commit();
    return refund;
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
};
