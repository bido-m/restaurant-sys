import Joi from "joi";
import { uuidField, uuidParamSchema } from "../../utils/validationHelpers.js";

export const stationIdSchema = uuidParamSchema("id", "Station ID");

export const createStationSchema = {
  body: Joi.object({
    branch_id: uuidField("Branch ID", { required: true }),
    name: Joi.string().trim().min(2).max(100).required(),
    code: Joi.string().trim().max(50).allow("", null).optional(),
    sort_order: Joi.number().integer().min(0).optional(),
  }),
};

export const getStationsQuerySchema = {
  query: Joi.object({
    branch_id: uuidField("Branch ID", { optional: true }),
  }),
};

export const updateStationSchema = {
  params: stationIdSchema.params,
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).optional(),
    code: Joi.string().trim().max(50).allow("", null).optional(),
    sort_order: Joi.number().integer().min(0).optional(),
  }).min(1),
};
