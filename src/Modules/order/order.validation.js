import Joi from "joi";
import { uuidField } from "../../utils/validationHelpers.js";

const msg = (required, invalid = required) => ({
  "any.required": required,
  "string.empty": required,
  "*": invalid,
});

const ORDER_STATUSES = [
  "received",
  "in preparation",
  "out for delivery",
  "delivered",
  "ready",
  "completed",
  "cancelled",
];

export const ORDER_SOURCES = [
  "web",
  "whatsapp",
  "messenger",
  "instagram",
  "in_branch",
];

const branchMsg = msg("برجاء اختيار فرع أولاً", "برجاء اختيار فرع صحيح");
const zoneMsg = msg("برجاء اختيار منطقة التوصيل", "برجاء اختيار منطقة توصيل صحيحة");
const orderMsg = msg("برجاء اختيار الطلب أولاً", "برجاء اختيار طلب صحيح");

const status = Joi.string().valid(...ORDER_STATUSES)
  .messages(msg("برجاء اختيار حالة الطلب", "برجاء اختيار حالة صحيحة"));
const orderType = Joi.string().valid("delivery", "pickup")
  .messages(msg("برجاء اختيار توصيل أو استلام من الفرع"));
const source = Joi.string().valid(...ORDER_SOURCES)
  .messages(msg("برجاء اختيار مصدر الطلب", "برجاء اختيار مصدر صحيح"));
const fullName = Joi.string().trim().min(2).max(150)
  .messages(msg("برجاء إدخال الاسم", "الاسم لازم يكون من 2 إلى 150 حرف"));
const reservePhone = Joi.string().trim().pattern(/^01[0125][0-9]{8}$/).allow("", null)
  .messages({ "*": "برجاء إدخال رقم احتياطي صحيح من 11 رقم" });
const kitchenNotes = Joi.string().trim().max(1000).allow("", null)
  .messages({ "*": "ملاحظات المطبخ لا تزيد عن 1000 حرف" });
const addressMsg = msg("برجاء إدخال العنوان بالتفصيل", "العنوان لازم يكون من 5 إلى 1000 حرف");
const optionalName = Joi.string().allow("", null).optional()
  .messages({ "*": "الاسم غير صحيح" });
const price = Joi.number().min(0).optional()
  .messages({ "*": "السعر غير صحيح" });

const additionItemSchema = Joi.object({
  addition_id: uuidField("Addition ID", { required: true })
    .messages(msg("برجاء اختيار الإضافة", "برجاء اختيار إضافة صحيحة")),
  quantity: Joi.number().integer().min(1).max(50).default(1)
    .messages({ "*": "كمية الإضافة لازم تكون من 1 إلى 50" }),
  addition_name: optionalName,
  price,
});

const orderItemSchema = Joi.object({
  product_id: uuidField("Product ID", { required: true })
    .messages(msg("برجاء اختيار المنتج", "برجاء اختيار منتج صحيح")),
  product_size_id: uuidField("Product Size ID", { required: true })
    .messages(msg("برجاء اختيار الحجم", "برجاء اختيار حجم صحيح")),
  discount_id: uuidField("Discount ID", { nullable: true })
    .messages({ "*": "برجاء اختيار خصم صحيح" }),
  quantity: Joi.number().integer().min(1).max(100).required()
    .messages(msg("برجاء تحديد الكمية", "الكمية لازم تكون من 1 إلى 100")),
  product_name: optionalName,
  size_name: optionalName,
  product_price: price,
  additions: Joi.array().items(additionItemSchema).default([])
    .messages({ "array.base": "الإضافات غير صحيحة" }),
  notes: Joi.string().trim().max(500).allow("", null).optional()
    .messages({ "*": "ملاحظات المنتج لا تزيد عن 500 حرف" }),
});

const items = Joi.array().items(orderItemSchema).min(1)
  .messages({
    "any.required": "برجاء إضافة منتج واحد على الأقل",
    "array.min": "برجاء إضافة منتج واحد على الأقل",
    "array.base": "المنتجات غير صحيحة",
  });

const requiredZone = Joi.string().trim().uuid().allow(null)
  .when("order_type", {
    is: "delivery",
    then: Joi.string().trim().uuid().required(),
  })
  .messages(zoneMsg);

export const createOrderSchema = {
  body: Joi.object({
    branch_id: uuidField("Branch ID", { required: true }).messages(branchMsg),
    order_type: orderType.required(),
    source: source.default("web"),
    full_name: fullName.required(),
    phone: Joi.string().trim().pattern(/^01[0125][0-9]{8}$/).required()
      .messages(msg("برجاء إدخال رقم الموبايل", "برجاء إدخال رقم موبايل صحيح من 11 رقم")),
    reserve_phone: reservePhone,
    address_details: Joi.string().trim().max(1000).allow("", null)
      .when("order_type", {
        is: "delivery",
        then: Joi.string().trim().min(5).max(1000).required(),
      })
      .messages(addressMsg),
    delivery_zone_id: requiredZone,
    kitchen_notes: kitchenNotes,
    items: items.required(),
  }),
};

export const updateOrderStatusSchema = {
  params: Joi.object({
    id: uuidField("Order ID").required().messages(orderMsg),
  }),
  body: Joi.object({
    status: status.required(),
  }),
};

export const getOrdersQuerySchema = {
  query: Joi.object({
    status: status.optional(),
    order_type: orderType.optional(),
    source: source.optional(),
    branch_id: Joi.string().trim().uuid().optional().messages(branchMsg),
    page: Joi.number().integer().min(1).optional()
      .messages({ "*": "رقم الصفحة غير صحيح" }),
    limit: Joi.number().integer().min(1).max(100).optional()
      .messages({ "*": "عدد النتائج يجب أن يكون من 1 إلى 100" }),
    kitchen_station_id: Joi.string().trim().uuid().optional()
      .messages(msg("برجاء اختيار محطة", "برجاء اختيار محطة صحيحة")),
  }),
};

export const updateOrderAiSchema = Joi.object({
  tracking_code: Joi.string().trim().optional()
    .messages(msg("برجاء إدخال كود التتبع", "كود التتبع غير صحيح")),
  order_id: uuidField("Order ID").optional().messages(orderMsg),
  phone: Joi.string().trim().optional()
    .messages(msg("برجاء إدخال رقم الموبايل", "رقم الموبايل غير صحيح")),
  full_name: fullName.optional(),
  reserve_phone: reservePhone.optional(),
  branch_id: uuidField("Branch ID").optional().messages(branchMsg),
  order_type: orderType.optional(),
  delivery_zone_id: Joi.string().trim().uuid().allow("", null).optional()
    .messages(zoneMsg),
  address_details: Joi.string().trim().min(5).max(1000).allow("", null).optional()
    .messages(addressMsg),
  kitchen_notes: kitchenNotes.optional(),
  items: items.optional(),
})
  .or("full_name", "reserve_phone", "branch_id", "order_type", "delivery_zone_id", "address_details", "kitchen_notes", "items")
  .messages({
    "object.missing": "يرجى تحديد حقل واحد على الأقل لتعديله في الطلب",
  });

export const previewOrderSchema = {
  body: Joi.object({
    branch_id: uuidField("Branch ID", { required: true }).messages(branchMsg),
    order_type: orderType.required(),
    delivery_zone_id: requiredZone,
    address_details: Joi.string().trim().max(1000).allow("", null).optional()
      .messages(addressMsg),
    items: items.required(),
  }),
};