import {
  createStationService,
  getStationsService,
  updateStationService,
  toggleStationService,
} from "./kitchenStation.service.js";
import { successCreate, successFetch, successUpdate } from "../../services/success.response.js";

export const createStation = async (req, res, next) => {
  try {
    const data = await createStationService(req.user, req.body);
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getStations = async (req, res, next) => {
  try {
    const data = await getStationsService(req.user, req.query);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const updateStation = async (req, res, next) => {
  try {
    const data = await updateStationService(req.user, req.params.id, req.body);
    successUpdate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const toggleStation = async (req, res, next) => {
  try {
    const data = await toggleStationService(req.user, req.params.id);
    successUpdate({ res, data });
  } catch (err) {
    next(err);
  }
};
