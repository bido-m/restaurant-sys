import Joi from "joi";

const msg = (required, invalid = required) => ({
  "any.required": required,
  "string.empty": required,
  "*": invalid,
});

const userId = Joi.string().uuid().required()
  .messages(msg("برجاء اختيار المستخدم أولاً", "برجاء اختيار مستخدم صحيح"));

export const changeBranchSchema = {
  params: Joi.object({
    id: userId,
  }),
  body: Joi.object({
    branch_id: Joi.string().uuid().required()
      .messages(msg("برجاء اختيار فرع أولاً", "برجاء اختيار فرع صحيح")),
  }),
};

export const updateUserSchema = {
  params: Joi.object({
    id: userId,
  }),
  body: Joi.object({
    first_name: Joi.string().trim().min(2).max(50)
      .messages(msg("برجاء إدخال الاسم الأول", "الاسم الأول لازم يكون من 2 إلى 50 حرف")),
    last_name: Joi.string().trim().min(2).max(50)
      .messages(msg("برجاء إدخال اسم العائلة", "اسم العائلة لازم يكون من 2 إلى 50 حرف")),
    phone: Joi.string().trim().pattern(/^01[0125][0-9]{8}$/)
      .messages(msg("برجاء إدخال رقم الموبايل", "برجاء إدخال رقم موبايل صحيح من 11 رقم")),
    email: Joi.string().trim().email()
      .messages(msg("برجاء إدخال البريد الإلكتروني", "برجاء إدخال بريد إلكتروني صحيح")),
  }).min(1)
    .messages({ "object.min": "برجاء تعديل بيان واحد على الأقل" }),
};