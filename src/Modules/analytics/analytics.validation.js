import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

export const analyticsQuerySchema = {
  query: Joi.object({
    range: Joi.string().valid("day", "week", "month").optional(),
    branch_id: uuidField("Branch ID", { optional: true }),
    limit: Joi.number().integer().min(1).max(20).optional(),
  }),
};
