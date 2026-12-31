import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

const msg = (required, invalid = required) => ({
  "any.required": required,
  "string.empty": required,
  "*": invalid,
});

const shiftId = uuidField("Shift ID").required()
  .messages(msg("برجاء اختيار الوردية أولاً", "برجاء اختيار وردية صحيحة"));
const branchId = uuidField("Branch ID", { optional: true })
  .messages(msg("برجاء اختيار فرع أولاً", "برجاء اختيار فرع صحيح"));

export const shiftIdSchema = {
  params: Joi.object({ id: shiftId }),
};
export const shiftParamSchema = {
  params: Joi.object({ shiftId }),
};

export const openShiftSchema = {
  body: Joi.object({
    branch_id: branchId,
    opening_cash: Joi.number().min(0).default(0)
      .messages({ "*": "رصيد بداية الوردية لازم يكون رقم من 0 أو أكبر" }),
  }),
};

export const getShiftsQuerySchema = {
  query: Joi.object({
    branch_id: branchId,
    status: Joi.string().valid("open", "closed").optional()
      .messages(msg("برجاء اختيار حالة الوردية", "برجاء اختيار حالة صحيحة")),
  }),
};

export const closeShiftSchema = {
  params: shiftIdSchema.params,
  body: Joi.object({
    actual_cash: Joi.number().min(0).required()
      .messages(msg("برجاء إدخال المبلغ الموجود في الدرج", "المبلغ لازم يكون رقم من 0 أو أكبر")),
    close_note: Joi.string().trim().max(500).allow("", null).optional()
      .messages({ "*": "ملاحظة الإغلاق لا تزيد عن 500 حرف" }),
  }),
};

export const addMovementSchema = {
  params: shiftParamSchema.params,
  body: Joi.object({
    type: Joi.string().valid("expense", "withdrawal", "deposit").required()
      .messages(msg("برجاء اختيار نوع الحركة", "برجاء اختيار مصروف أو سحب أو إيداع")),
    amount: Joi.number().positive().required()
      .messages(msg("برجاء إدخال المبلغ", "المبلغ لازم يكون رقم أكبر من صفر")),
    reason: Joi.string().trim().min(2).max(255).required()
      .messages(msg("برجاء كتابة سبب الحركة", "السبب لازم يكون من 2 إلى 255 حرف")),
    notes: Joi.string().trim().max(500).allow("", null).optional()
      .messages({ "*": "الملاحظات لا تزيد عن 500 حرف" }),
  }),
};