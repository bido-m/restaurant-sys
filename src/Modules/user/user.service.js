import { userModel } from "../../DB/Models/user.model.js";
import { branchModel } from "../../DB/Models/branch.model.js";
import { AppError } from "../../utils/AppError.js";
import { parsePagination } from "../../utils/branchAccess.js";

export const profileService = async (userId) => {
  const data = await userModel.findByPk(userId, {
    attributes: { exclude: ["password"] },
    include: [
      {
        model: branchModel,
        as: "branch",
        attributes: ["id", "name"],
      },
    ],
  });
  if (!data) throw new AppError(404, "User Not Found!");
  return data;
};

export const getAllService = async (query) => {
  const { limit, offset } = parsePagination(query);
  return userModel.findAndCountAll({
    attributes: { exclude: ["password"] },
    include: [
      {
        model: branchModel,
        as: "branch",
        attributes: ["id", "name"],
      },
    ],
    order: [["createdAt", "DESC"]],
    ...(limit !== undefined && { limit, offset }),
  });
};

export const getOneService = async (id) => {
  const data = await userModel.findByPk(id, {
    attributes: { exclude: ["password"] },
    include: [
      {
        model: branchModel,
        as: "branch",
        attributes: ["id", "name"],
      },
    ],
  });
  if (!data) throw new AppError(404, "User Not Found!");
  return data;
};

export const changeBranchService = async (id, branch_id) => {
  const branch = await branchModel.findByPk(branch_id);
  if (!branch) throw new AppError(404, "Branch Not Found!");
  const user = await userModel.findByPk(id);
  if (!user) throw new AppError(404, "User Not Found!");
  user.branch_id = branch_id;
  await user.save();
  return { message: "Branch updated successfully" };
};

export const updateService = async (id, authUser, { first_name, last_name, phone, email }) => {
  if (authUser?.role === "branch_manager" && authUser.id !== id) {
    throw new AppError(403, "Branch managers can only update their own account!");
  }
  const user = await userModel.findByPk(id);
  if (!user) throw new AppError(404, "User Not Found!");
  if (email && email !== user.email) {
    const existEmail = await userModel.findOne({ where: { email } });
    if (existEmail) throw new AppError(409, "Email already in use!");
  }
  if (phone && phone !== user.phone) {
    const existPhone = await userModel.findOne({ where: { phone } });
    if (existPhone) throw new AppError(409, "Phone already in use!");
  }
  user.set({
    ...(first_name !== undefined && { first_name }),
    ...(last_name !== undefined && { last_name }),
    ...(phone !== undefined && { phone }),
    ...(email !== undefined && { email }),
  });
  if (!user.changed()) {
    throw new AppError(400, "No changes detected. Data is identical!");
  }
  await user.save();
  const { password, ...updatedData } = user.toJSON();
  return updatedData;
};

export const removeService = async (id, authUser) => {
  if (authUser && authUser.id === id) {
    throw new AppError(400, "You cannot delete your own account!");
  }
  const deletedCount = await userModel.destroy({ where: { id } });
  if (!deletedCount) throw new AppError(404, "User Not Found!");
};
