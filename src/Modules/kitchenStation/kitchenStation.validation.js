import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

const msg = (required, invalid = required) => ({
  "any.required": required,
  "string.empty": required,
  "*": invalid,
});

const branchRequired = msg("برجاء اختيار فرع أولاً", "برجاء اختيار فرع صحيح");
const name = Joi.string().trim().min(2).max(100)
  .messages(msg("برجاء إدخال اسم المحطة", "اسم المحطة لازم يكون من 2 إلى 100 حرف"));
const code = Joi.string().trim().max(50).allow("", null).optional()
  .messages({ "*": "كود المحطة لازم يكون نص لا يزيد عن 50 حرف" });
const sortOrder = Joi.number().integer().min(0).optional()
  .messages({ "*": "الترتيب لازم يكون رقم صحيح من 0 أو أكبر" });

export const stationIdSchema = {
  params: Joi.object({
    id: uuidField("Station ID").required()
      .messages(msg("برجاء اختيار محطة أولاً", "برجاء اختيار محطة صحيحة")),
  }),
};

export const createStationSchema = {
  body: Joi.object({
    branch_id: uuidField("Branch ID", { required: true }).messages(branchRequired),
    name: name.required(),
    code,
    sort_order: sortOrder,
  }),
};

export const getStationsQuerySchema = {
  query: Joi.object({
    branch_id: uuidField("Branch ID", { optional: true }).messages(branchRequired),
  }),
};

export const updateStationSchema = {
  params: stationIdSchema.params,
  body: Joi.object({
    name: name.optional(),
    code,
    sort_order: sortOrder,
  }).min(1)
    .messages({ "object.min": "برجاء تعديل بيان واحد على الأقل" }),
};