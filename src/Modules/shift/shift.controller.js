import { sequelize } from "../../DB/connection.js";
import { cashierShiftModel } from "../../DB/Models/cashierShift.model.js";
import { cashMovementModel } from "../../DB/Models/cashMovement.model.js";
import { orderPaymentModel } from "../../DB/Models/orderPayment.model.js";
import { refundModel } from "../../DB/Models/refund.model.js";
import { AppError } from "../../utils/AppError.js";
import { assertBranchAccess } from "../../utils/branchAccess.js";
import { successCreate, successFetch, successUpdate } from "../../services/success.response.js";

export const openShift = async (req, res, next) => {
  try {
    const branch_id = req.user.branch_id || req.body.branch_id;
    const opening_cash = Number(req.body.opening_cash || 0);
    if (!branch_id) throw new AppError(400, "الفرع مطلوب");
    if (opening_cash < 0) throw new AppError(400, "العهدة الافتتاحية غير صالحة");

    const existing = await cashierShiftModel.findOne({
      where: { user_id: req.user.id, status: "open" },
    });
    if (existing) throw new AppError(400, "عندك وردية مفتوحة بالفعل");

    const data = await cashierShiftModel.create({
      branch_id,
      user_id: req.user.id,
      opening_cash,
    });
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getCurrentShift = async (req, res, next) => {
  try {
    const data = await cashierShiftModel.findOne({
      where: { user_id: req.user.id, status: "open" },
      include: [{ model: cashMovementModel, as: "movements" }],
    });
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getShifts = async (req, res, next) => {
  try {
    const where = {};
    if (req.user.role === "branch_manager") where.branch_id = req.user.branch_id;
    else if (req.query.branch_id) where.branch_id = req.query.branch_id;
    if (req.query.status) where.status = req.query.status;

    const data = await cashierShiftModel.findAll({
      where,
      order: [["opened_at", "DESC"]],
    });
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const addMovement = async (req, res, next) => {
  try {
    const { shiftId } = req.params;
    const { type, amount, reason, notes } = req.body;

    if (!["expense", "withdrawal", "deposit"].includes(type)) {
      throw new AppError(400, "نوع الحركة غير صالح");
    }
    if (!amount || Number(amount) <= 0 || !reason) {
      throw new AppError(400, "المبلغ والسبب مطلوبين");
    }

    const shift = await cashierShiftModel.findByPk(shiftId);
    if (!shift) throw new AppError(404, "الوردية غير موجودة");
    if (shift.status !== "open") throw new AppError(400, "الوردية مغلقة");
    assertBranchAccess(req.user, shift.branch_id);

    const data = await cashMovementModel.create({
      shift_id: shift.id,
      branch_id: shift.branch_id,
      created_by: req.user.id,
      type,
      amount: Number(amount),
      reason,
      notes: notes || null,
    });
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getMovements = async (req, res, next) => {
  try {
    const shift = await cashierShiftModel.findByPk(req.params.shiftId);
    if (!shift) throw new AppError(404, "الوردية غير موجودة");
    assertBranchAccess(req.user, shift.branch_id);

    const data = await cashMovementModel.findAll({
      where: { shift_id: shift.id },
      order: [["createdAt", "DESC"]],
    });
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const closeShift = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const actual_cash = Number(req.body.actual_cash);
    const close_note = req.body.close_note || null;

    if (Number.isNaN(actual_cash) || actual_cash < 0) {
      throw new AppError(400, "المبلغ الفعلي في الدرج مطلوب");
    }

    const shift = await cashierShiftModel.findByPk(id, { transaction });
    if (!shift) throw new AppError(404, "الوردية غير موجودة");
    if (shift.status === "closed") throw new AppError(400, "الوردية مغلقة بالفعل");
    assertBranchAccess(req.user, shift.branch_id);

    const [payments, refunds, movements] = await Promise.all([
      orderPaymentModel.findAll({ where: { shift_id: id, status: "paid" }, transaction }),
      refundModel.findAll({ where: { shift_id: id }, transaction }),
      cashMovementModel.findAll({ where: { shift_id: id }, transaction }),
    ]);

    const sumBy = (arr, fn) => arr.filter(fn).reduce((s, r) => s + Number(r.amount), 0);

    const total_cash_sales = sumBy(payments, (p) => p.method === "cash");
    const total_card_sales = sumBy(payments, (p) => p.method === "card");
    const total_wallet_sales = sumBy(payments, (p) => p.method === "wallet");
    const total_instapay_sales = sumBy(payments, (p) => p.method === "instapay");

    const total_cash_refunds = sumBy(refunds, (r) => r.method === "cash");
    const total_expenses = sumBy(movements, (m) => m.type === "expense");
    const total_withdrawals = sumBy(movements, (m) => m.type === "withdrawal");
    const total_deposits = sumBy(movements, (m) => m.type === "deposit");

    const expected_cash =
      Number(shift.opening_cash) +
      total_cash_sales +
      total_deposits -
      total_cash_refunds -
      total_expenses -
      total_withdrawals;

    const cash_difference = Number((actual_cash - expected_cash).toFixed(2));

    await shift.update(
      {
        status: "closed",
        closed_at: new Date(),
        expected_cash: expected_cash.toFixed(2),
        actual_cash: actual_cash.toFixed(2),
        cash_difference: cash_difference.toFixed(2),
        total_cash_sales: total_cash_sales.toFixed(2),
        total_card_sales: total_card_sales.toFixed(2),
        total_wallet_sales: total_wallet_sales.toFixed(2),
        total_instapay_sales: total_instapay_sales.toFixed(2),
        total_cash_refunds: total_cash_refunds.toFixed(2),
        total_expenses: total_expenses.toFixed(2),
        total_withdrawals: total_withdrawals.toFixed(2),
        total_deposits: total_deposits.toFixed(2),
        close_note,
      },
      { transaction },
    );

    await transaction.commit();
    successUpdate({ res, data: shift });
  } catch (err) {
    await transaction.rollback();
    next(err);
  }
};

export const getShiftReport = async (req, res, next) => {
  try {
    const shift = await cashierShiftModel.findByPk(req.params.id, {
      include: [{ model: cashMovementModel, as: "movements" }],
    });
    if (!shift) throw new AppError(404, "الوردية غير موجودة");
    assertBranchAccess(req.user, shift.branch_id);

    successFetch({ res, data: shift });
  } catch (err) {
    next(err);
  }
};