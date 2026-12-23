import { getSales } from "./sales.service.js";
import { successFetch } from "../../services/success.response";

export const salesController = async (req, res, next) => {
  try {
    const data = await getSales(req.user.branch_id);
    successFetch({ res, data })
  } catch (error) {
    next(error);
  }
};