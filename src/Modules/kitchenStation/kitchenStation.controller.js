import { kitchenStationModel } from "../../DB/Models/kitchenStation.model.js";
import { AppError } from "../../utils/AppError.js";
import { assertBranchAccess } from "../../utils/branchAccess.js";
import { successCreate, successFetch, successUpdate } from "../../services/success.response.js";

export const createStation = async (req, res, next) => {
  try {
    const { branch_id, name, code, sort_order } = req.body;
    if (!branch_id || !name) throw new AppError(400, "الفرع والاسم مطلوبين");
    assertBranchAccess(req.user, branch_id);

    const data = await kitchenStationModel.create({ branch_id, name, code, sort_order });
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getStations = async (req, res, next) => {
  try {
    const where = {};
    if (req.user.role === "branch_manager") where.branch_id = req.user.branch_id;
    else if (req.query.branch_id) where.branch_id = req.query.branch_id;

    const data = await kitchenStationModel.findAll({
      where,
      order: [["sort_order", "ASC"]],
    });
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const updateStation = async (req, res, next) => {
  try {
    const station = await kitchenStationModel.findByPk(req.params.id);
    if (!station) throw new AppError(404, "القسم غير موجود");
    assertBranchAccess(req.user, station.branch_id);

    const { name, code, sort_order } = req.body;
    await station.update({ name, code, sort_order });
    successUpdate({ res, data: station });
  } catch (err) {
    next(err);
  }
};

export const toggleStation = async (req, res, next) => {
  try {
    const station = await kitchenStationModel.findByPk(req.params.id);
    if (!station) throw new AppError(404, "القسم غير موجود");
    assertBranchAccess(req.user, station.branch_id);

    station.is_active = !station.is_active;
    await station.save();
    successUpdate({ res, data: station });
  } catch (err) {
    next(err);
  }
};