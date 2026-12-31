import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

const msg = (required, invalid = required) => ({
  "any.required": required,
  "string.empty": required,
  "*": invalid,
});

const COMPLAINT_STATUSES = ["open", "in_review", "resolved", "escalated", "closed"];
const COMPLAINT_PRIORITIES = ["low", "medium", "high", "urgent"];
const COMPLAINT_SOURCES = ["web", "whatsapp", "messenger", "instagram"];

const status = Joi.string().valid(...COMPLAINT_STATUSES).optional()
  .messages(msg("برجاء اختيار حالة الشكوى", "برجاء اختيار حالة صحيحة"));
const priority = Joi.string().valid(...COMPLAINT_PRIORITIES)
  .messages(msg("برجاء اختيار الأولوية", "برجاء اختيار أولوية صحيحة"));
const source = Joi.string().valid(...COMPLAINT_SOURCES)
  .messages(msg("برجاء اختيار مصدر الشكوى", "برجاء اختيار مصدر صحيح"));
const category = Joi.string().trim().max(50)
  .messages(msg("برجاء اختيار نوع الشكوى", "برجاء اختيار نوع شكوى صحيح"));
const branchId = uuidField("Branch ID").optional()
  .messages(msg("برجاء اختيار فرع أولاً", "برجاء اختيار فرع صحيح"));

export const createComplaintSchema = {
  body: Joi.object({
    customer_name: Joi.string().trim().min(2).max(150).required()
      .messages(msg("برجاء إدخال الاسم", "الاسم لازم يكون من 2 إلى 150 حرف")),
    phone: Joi.string().trim().pattern(/^01[0125][0-9]{8}$/).required()
      .messages(msg("برجاء إدخال رقم الموبايل", "برجاء إدخال رقم موبايل صحيح من 11 رقم")),
    category: category.default("other"),
    priority: priority.default("medium"),
    description: Joi.string().trim().min(5).max(2000).required()
      .messages(msg("برجاء كتابة تفاصيل الشكوى", "تفاصيل الشكوى لازم تكون من 5 إلى 2000 حرف")),
    tracking_code: Joi.string().trim().max(20).optional()
      .messages(msg("برجاء إدخال كود التتبع", "كود التتبع غير صحيح")),
    branch_id: branchId,
    order_id: uuidField("Order ID").optional()
      .messages(msg("برجاء اختيار الطلب", "برجاء اختيار طلب صحيح")),
    source: source.default("web"),
  }),
};

export const getComplaintsQuerySchema = {
  query: Joi.object({
    status,
    priority: priority.optional(),
    source: source.optional(),
    category: category.optional(),
    branch_id: branchId,
    page: Joi.number().integer().min(1).optional()
      .messages({ "*": "رقم الصفحة غير صحيح" }),
    limit: Joi.number().integer().min(1).max(100).optional()
      .messages({ "*": "عدد النتائج يجب أن يكون من 1 إلى 100" }),
  }),
};

export const trackComplaintQuerySchema = {
  query: Joi.object({
    ticket_code: Joi.string().trim().max(20).optional()
      .messages(msg("برجاء إدخال كود الشكوى", "كود الشكوى غير صحيح")),
    phone: Joi.string().trim().max(20).optional()
      .messages(msg("برجاء إدخال رقم الموبايل", "رقم الموبايل غير صحيح")),
  }).or("ticket_code", "phone")
    .messages({ "object.missing": "برجاء إدخال كود الشكوى أو رقم الموبايل" }),
};

export const updateComplaintSchema = {
  params: Joi.object({
    id: uuidField("Complaint ID").required()
      .messages(msg("برجاء اختيار الشكوى أولاً", "برجاء اختيار شكوى صحيحة")),
  }),
  body: Joi.object({
    status,
    priority: priority.optional(),
    resolution_note: Joi.string().trim().max(2000).allow("", null).optional()
      .messages({ "*": "ملاحظة الحل لازم تكون نص لا يزيد عن 2000 حرف" }),
  }).or("status", "priority", "resolution_note")
    .messages({ "object.missing": "برجاء تعديل الحالة أو الأولوية أو ملاحظة الحل" }),
};