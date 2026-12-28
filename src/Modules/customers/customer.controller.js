import { customerModel } from "../../DB/Models/customer.model.js";
import { successFetch } from "../../services/success.response.js";
import { getOneService } from "./customer.service.js";
import { parsePagination } from "../../utils/branchAccess.js";

export const getAll = async (req, res, next) => {
  try{
    const { limit, offset } = parsePagination(req.query);
    const data = await customerModel.findAndCountAll({
      order: [["createdAt", "DESC"]],
      ...(limit !== undefined && { limit, offset }),
    });
    successFetch({ res, data });
  }catch(error){
    return next(error);
  }
};

export const getAllVip = async (req, res, next) => {
  try{
    const { limit, offset } = parsePagination(req.query);
    const data = await customerModel.findAndCountAll({
      where: {
        is_vip: true,
      },
      order: [["createdAt", "DESC"]],
      ...(limit !== undefined && { limit, offset }),
    });
    successFetch({ res, data });
  }catch(error){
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
