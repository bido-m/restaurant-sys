import { customerModel } from "../../DB/Models/customer.model";
import { successFetch } from "../../services/success.response";
import { getOneService } from "./customer.service";

export const getAll = async (req, res, nest) => {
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

export const getAllVip = async (req, res, nest) => {
  try{
    const { limit, offset } = parsePagination(req.query);
    const data = await customerModel.findAndCountAll(
      {
        order: [["createdAt", "DESC"]],
        ...(limit !== undefined && { limit, offset }),
      },
      {
        where: {
          is_vip: true,
        },
      },
    );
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
