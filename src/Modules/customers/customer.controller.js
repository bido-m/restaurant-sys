import { successFetch, successUpdate } from "../../services/success.response.js";
import {
  getAllService,
  getAllVipService,
  getOneService,
  updateService,
} from "./customer.service.js";

export const getAll = async (req, res, next) => {
  try {
    const data = await getAllService(req.query);
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const getAllVip = async (req, res, next) => {
  try {
    const data = await getAllVipService(req.query);
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = await getOneService(id);
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = await updateService(id, req.body);
    successUpdate({ res, data });
  } catch (error) {
    return next(error);
  }
};
