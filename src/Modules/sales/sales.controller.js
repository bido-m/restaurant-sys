import { getSales } from "./sales.service.js";
import { successFetch } from "../../services/success.response.js";

export const salesController = async (req, res, next) => {
  try {
    const data = await getSales({ user: req.user, query: req.query });
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};