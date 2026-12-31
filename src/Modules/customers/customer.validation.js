import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

const msg = (required, invalid = required) => ({
  "any.required": required,
  "string.empty": required,
  "*": invalid,
});

export const customerIdParamSchema = {
  params: Joi.object({
    id: uuidField("Customer ID").required()
      .messages(msg("برجاء اختيار العميل أولاً", "برجاء اختيار عميل صحيح")),
  }),
};

export const updateCustomerSchema = {
  params: customerIdParamSchema.params,
  body: Joi.object({
    full_name: Joi.string().trim().min(2).max(150).optional()
      .messages(msg("برجاء إدخال اسم العميل", "اسم العميل لازم يكون من 2 إلى 150 حرف")),
    phone: Joi.string().trim().pattern(/^01[0125][0-9]{8}$/).optional()
      .messages(msg("برجاء إدخال رقم الموبايل", "برجاء إدخال رقم موبايل صحيح من 11 رقم")),
    is_vip: Joi.boolean().optional()
      .messages({ "*": "برجاء تحديد إذا كان العميل VIP أو لا" }),
  }).min(1)
    .messages({ "object.min": "برجاء تعديل بيان واحد على الأقل" }),
};