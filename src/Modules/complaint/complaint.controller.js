import {
  createComplaintService,
  getComplaintsService,
  trackComplaintService,
  updateComplaintService,
} from "./complaint.service.js";
import {
  successCreate,
  successFetch,
  successUpdate,
} from "../../services/success.response.js";

export const createComplaint = async (req, res, next) => {
  try {
    const data = await createComplaintService(req.body);
    successCreate({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const getComplaints = async (req, res, next) => {
  try {
    const data = await getComplaintsService({
      user: req.user,
      query: req.query,
    });
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const trackComplaint = async (req, res, next) => {
  try {
    const { ticket_code, phone } = req.query;
    const data = await trackComplaintService({
      ticket_code,
      phone,
      user: req.user || null,
    });
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const updateComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, priority, resolution_note } = req.body;
    const data = await updateComplaintService({
      id,
      status,
      priority,
      resolution_note,
      user: req.user,
    });
    successUpdate({ res, data });
  } catch (error) {
    return next(error);
  }
};