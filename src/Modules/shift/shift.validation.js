import Joi from "joi";
import { uuidField, uuidParamSchema } from "../../utils/validationHelpers.js";

export const shiftIdSchema = uuidParamSchema("id", "Shift ID");
export const shiftParamSchema = uuidParamSchema("shiftId", "Shift ID");

export const openShiftSchema = {
  body: Joi.object({
    branch_id: uuidField("Branch ID", { optional: true }),
    opening_cash: Joi.number().min(0).default(0),
  }),
};

export const getShiftsQuerySchema = {
  query: Joi.object({
    branch_id: uuidField("Branch ID", { optional: true }),
    status: Joi.string().valid("open", "closed").optional(),
  }),
};

export const closeShiftSchema = {
  params: shiftIdSchema.params,
  body: Joi.object({
    actual_cash: Joi.number().min(0).required(),
    close_note: Joi.string().trim().max(500).allow("", null).optional(),
  }),
};

export const addMovementSchema = {
  params: shiftParamSchema.params,
  body: Joi.object({
    type: Joi.string().valid("expense", "withdrawal", "deposit").required(),
    amount: Joi.number().positive().required(),
    reason: Joi.string().trim().min(2).max(255).required(),
    notes: Joi.string().trim().max(500).allow("", null).optional(),
  }),
};
