import Joi from "joi";

const msg = (required, invalid = required) => ({
    "any.required": required,
    "string.empty": required,
    "*": invalid,
});

const name = Joi.string().min(3).required()
    .messages(msg("برجاء إدخال اسم المنطقة", "اسم المنطقة لازم يكون 3 حروف على الأقل"));
const price = Joi.number().min(0).required()
    .messages(msg("برجاء إدخال سعر التوصيل", "برجاء إدخال سعر توصيل صحيح"));
const delivery_time = Joi.number().min(0)
    .messages(msg("برجاء إدخال وقت التوصيل", "برجاء إدخال وقت توصيل صحيح"));

export const deliveryZoneSchema = Joi.object({
    branch_id: Joi.string().uuid().required()
        .messages(msg("برجاء اختيار فرع أولاً", "برجاء اختيار فرع صحيح")),
    name,
    price,
    delivery_time,
});

export const updateDeliverySchema = Joi.object({
    name,
    price,
    delivery_time,
});