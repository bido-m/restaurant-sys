import { kitchenStationModel } from "../../DB/Models/kitchenStation.model.js";
import { AppError } from "../../utils/AppError.js";
import { assertBranchAccess } from "../../utils/branchAccess.js";
import { delCacheByPrefix, withCache } from "../../utils/ttlCache.js";

const CACHE_TTL_MS = 60_000;

export const createStationService = async (user, { branch_id, name, code, sort_order }) => {
  if (!branch_id || !name) throw new AppError(400, "الفرع والاسم مطلوبين");
  assertBranchAccess(user, branch_id);
  const created = await kitchenStationModel.create({ branch_id, name, code, sort_order });
  delCacheByPrefix("ks:");
  return created;
};

export const getStationsService = async (user, query) => {
  const where = {};
  if (user.role !== "owner") where.branch_id = user.branch_id;
  else if (query.branch_id) where.branch_id = query.branch_id;

  const key = `ks:${where.branch_id || "all"}`;
  return withCache(key, CACHE_TTL_MS, () =>
    kitchenStationModel.findAll({
      where,
      order: [["sort_order", "ASC"]],
    }),
  );
};

export const updateStationService = async (user, id, { name, code, sort_order }) => {
  const station = await kitchenStationModel.findByPk(id);
  if (!station) throw new AppError(404, "القسم غير موجود");
  assertBranchAccess(user, station.branch_id);

  await station.update({ name, code, sort_order });
  delCacheByPrefix("ks:");
  return station;
};

export const toggleStationService = async (user, id) => {
  const station = await kitchenStationModel.findByPk(id);
  if (!station) throw new AppError(404, "القسم غير موجود");
  assertBranchAccess(user, station.branch_id);

  station.is_active = !station.is_active;
  await station.save();
  delCacheByPrefix("ks:");
  return station;
};
