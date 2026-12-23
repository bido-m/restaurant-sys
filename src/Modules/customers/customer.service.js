import { customerModel } from "../../DB/Models/customer.model.js";
import { AppError } from "../../utils/AppError.js";

export const getOneService = async (id) => {
  const data = await customerModel.findByPk(id);
  if (!data) {
    throw new AppError(404, "Customer Not Found");
  }
  return data;
};

export const updateService = async () => {};
