import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

const ORDER_SOURCES = ["web", "whatsapp", "messenger", "instagram", "in_branch"];

export const getSalesSchema = {
  query: Joi.object({
    branch_id: uuidField("Branch ID").optional(),
    order_type: Joi.string().valid("delivery", "pickup").optional(),
    source: Joi.string().valid(...ORDER_SOURCES).optional(),
    search: Joi.string().trim().max(100).optional(),
    from: Joi.date().iso().optional(),
    to: Joi.date().iso().optional(),
    page: Joi.number().integer().min(1).optional(),
    limit: Joi.number().integer().min(1).max(100).optional(),
  }),
};