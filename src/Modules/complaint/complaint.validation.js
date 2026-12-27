import Joi from "joi";
import { uuidField, uuidParamSchema } from "../../utils/validationHelpers.js";

const COMPLAINT_STATUSES = ["open", "in_review", "resolved", "escalated", "closed"];
const COMPLAINT_PRIORITIES = ["low", "medium", "high", "urgent"];
const COMPLAINT_SOURCES = ["web", "whatsapp", "messenger", "instagram"];

export const createComplaintSchema = {
  body: Joi.object({
    customer_name: Joi.string().trim().min(2).max(150).required(),
    phone: Joi.string()
      .trim()
      .pattern(/^01[0125][0-9]{8}$/)
      .required()
      .messages({ "string.pattern.base": "رقم الهاتف المصري غير صحيح" }),
    category: Joi.string().trim().max(50).default("other"),
    priority: Joi.string().valid(...COMPLAINT_PRIORITIES).default("medium"),
    description: Joi.string().trim().min(5).max(2000).required(),
    tracking_code: Joi.string().trim().max(20).optional(),
    branch_id: uuidField("Branch ID").optional(),
    order_id: uuidField("Order ID").optional(),
    source: Joi.string().valid(...COMPLAINT_SOURCES).default("web"),
  }),
};

export const getComplaintsQuerySchema = {
  query: Joi.object({
    status: Joi.string().valid(...COMPLAINT_STATUSES).optional(),
    priority: Joi.string().valid(...COMPLAINT_PRIORITIES).optional(),
    source: Joi.string().valid(...COMPLAINT_SOURCES).optional(),
    category: Joi.string().trim().max(50).optional(),
    branch_id: uuidField("Branch ID").optional(),
    page: Joi.number().integer().min(1).optional(),
    limit: Joi.number().integer().min(1).max(100).optional(),
  }),
};

export const trackComplaintQuerySchema = {
  query: Joi.object({
    ticket_code: Joi.string().trim().max(20).optional(),
    phone: Joi.string().trim().max(20).optional(),
  }).or("ticket_code", "phone"),
};

export const updateComplaintSchema = {
  params: uuidParamSchema("id", "Complaint ID").params,
  body: Joi.object({
    status: Joi.string().valid(...COMPLAINT_STATUSES).optional(),
    priority: Joi.string().valid(...COMPLAINT_PRIORITIES).optional(),
    resolution_note: Joi.string().trim().max(2000).allow("", null).optional(),
  }).or("status", "priority", "resolution_note"),
};