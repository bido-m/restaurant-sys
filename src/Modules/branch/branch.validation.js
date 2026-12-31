import Joi from "joi";

const msg = (required, invalid = required) => ({
    "any.required": required,
    "string.empty": required,
    "*": invalid,
});

export const branchSchema = Joi.object({
    name: Joi.string().min(3).required()
        .messages(msg("برجاء إدخال اسم الفرع", "اسم الفرع لازم يكون 3 حروف على الأقل")),
    phone: Joi.string().pattern(/^01[0125][0-9]{8}$/).required()
        .messages(msg("برجاء إدخال رقم موبايل الفرع", "برجاء إدخال رقم موبايل صحيح من 11 رقم")),
    address: Joi.string().min(5).required()
        .messages(msg("برجاء إدخال عنوان الفرع", "العنوان لازم يكون 5 حروف على الأقل")),
    map_url: Joi.string()
        .messages(msg("برجاء إدخال رابط الموقع على الخريطة", "برجاء إدخال رابط صحيح")),
});