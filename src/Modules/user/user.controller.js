import {
  profileService,
  getAllService,
  getOneService,
  changeBranchService,
  updateService,
  removeService,
} from "./user.service.js";
import { successFetch, successUpdate, successDelete } from "../../services/success.response.js";

const profile = async (req, res, next) => {
  try {
    const data = await profileService(req.user.id);
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

const getAll = async (req, res, next) => {
  try {
    const data = await getAllService(req.query);
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

const getOne = async (req, res, next) => {
  try {
    const data = await getOneService(req.params.id);
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

const changeBranch = async (req, res, next) => {
  try {
    const data = await changeBranchService(req.params.id, req.body.branch_id);
    successUpdate({ res, data });
  } catch (error) {
    return next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const data = await updateService(req.params.id, req.user, req.body);
    successUpdate({ res, data });
  } catch (error) {
    return next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await removeService(req.params.id, req.user);
    successDelete({ res });
  } catch (error) {
    return next(error);
  }
};

export { profile, getAll, getOne, changeBranch, update, remove };
