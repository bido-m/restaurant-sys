import {
  openShiftService,
  getCurrentShiftService,
  getShiftsService,
  addMovementService,
  getMovementsService,
  closeShiftService,
  getShiftReportService,
} from "./shift.service.js";
import { successCreate, successFetch, successUpdate } from "../../services/success.response.js";

export const openShift = async (req, res, next) => {
  try {
    const data = await openShiftService(req.user, req.body);
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getCurrentShift = async (req, res, next) => {
  try {
    const data = await getCurrentShiftService(req.user);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getShifts = async (req, res, next) => {
  try {
    const data = await getShiftsService(req.user, req.query);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const addMovement = async (req, res, next) => {
  try {
    const data = await addMovementService(req.user, req.params.shiftId, req.body);
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getMovements = async (req, res, next) => {
  try {
    const data = await getMovementsService(req.user, req.params.shiftId);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const closeShift = async (req, res, next) => {
  try {
    const data = await closeShiftService(req.user, req.params.id, req.body);
    successUpdate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getShiftReport = async (req, res, next) => {
  try {
    const data = await getShiftReportService(req.user, req.params.id);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};
