import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

export const analyticsQuerySchema = {
  query: Joi.object({
    range: Joi.string().valid("day", "week", "month").optional()
      .messages({ "*": "برجاء اختيار فترة صحيحة" }),
    branch_id: uuidField("Branch ID", { optional: true })
      .messages({ "*": "برجاء اختيار فرع صحيح" }),
    limit: Joi.number().integer().min(1).max(20).optional()
      .messages({ "*": "عدد النتائج يجب أن يكون من 1 إلى 20" }),
  }),
};