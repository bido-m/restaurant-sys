import Joi from "joi";
import { uuidParamSchema } from "../../utils/validationHelpers.js";

export const customerIdParamSchema = uuidParamSchema("id", "Customer ID");

export const updateCustomerSchema = {
  params: customerIdParamSchema.params,
  body: Joi.object({
    full_name: Joi.string().trim().min(2).max(150).optional(),
    phone: Joi.string()
      .trim()
      .pattern(/^01[0125][0-9]{8}$/)
      .optional(),
    is_vip: Joi.boolean().optional(),
  }).min(1),
};
