import Joi from "joi";

const msg = (required, invalid = required) => ({
    "any.required": required,
    "string.empty": required,
    "*": invalid,
});

const phone = Joi.string().pattern(/^01[0125][0-9]{8}$/).required()
    .messages(msg("برجاء إدخال رقم الموبايل", "برجاء إدخال رقم موبايل صحيح من 11 رقم"));

export const registerSchema = Joi.object({
    branch_id: Joi.string().uuid().allow(null)
        .messages(msg("برجاء اختيار فرع أولاً", "برجاء اختيار فرع صحيح")),
    first_name: Joi.string().min(3).required()
        .messages(msg("برجاء إدخال الاسم الأول", "الاسم الأول لازم يكون 3 حروف على الأقل")),
    last_name: Joi.string().min(3).required()
        .messages(msg("برجاء إدخال اسم العائلة", "اسم العائلة لازم يكون 3 حروف على الأقل")),
    phone,
    email: Joi.string().email()
        .messages(msg("برجاء إدخال البريد الإلكتروني", "برجاء إدخال بريد إلكتروني صحيح")),
    password: Joi.string().min(8).max(30).required()
        .messages(msg("برجاء إدخال كلمة المرور", "كلمة المرور لازم تكون من 8 إلى 30 حرف")),
    confirmPassword: Joi.string().valid(Joi.ref("password")).required()
        .messages(msg("برجاء تأكيد كلمة المرور", "كلمتا المرور غير متطابقتين")),
    role: Joi.string().valid("owner", "branch_manager", "cashier", "kitchen").required()
        .messages(msg("برجاء اختيار الوظيفة", "برجاء اختيار وظيفة صحيحة")),
});

export const loginSchema = Joi.object({
    phone,
    password: Joi.string().required()
        .messages(msg("برجاء إدخال كلمة المرور")),
});