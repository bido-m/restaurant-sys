import {
  createOrderService,
  getAllOrdersService,
  getOneOrderService,
  updateOrderStatusService,
  updatePaymentStatusService,
  previewOrderService,
  updateOrderItemStatusService,
  addOrderPaymentsService,
  cancelOrderByStaffService,
  refundOrderService,
} from "./order.service.js";
import { successCreate, successFetch, successUpdate } from "../../services/success.response.js";


export const createOrder = async (req, res, next) => {
  try {
    const data = await createOrderService(req.body);
    successCreate({ res, data });
  } catch (error) {
    return next(error);
  }
};


export const getAllOrders = async (req, res, next) => {
  try {
    const data = await getAllOrdersService({ user: req.user, query: req.query });
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};


export const getOneOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = await getOneOrderService({ id, user: req.user });
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};


export const updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const data = await updateOrderStatusService({ id, status, user: req.user });
    successUpdate({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const updatePaymentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const data = await updatePaymentStatusService({ id, status, user: req.user });
    successUpdate({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const previewOrder = async (req, res, next) => {
  try {
    const data = await previewOrderService({
      ...req.body,
      address_details:
        req.body.address_details ||
        (req.body.order_type === "delivery" ? "Pending customer address" : null),
    });
    successFetch({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const updateOrderItemStatus = async (req, res, next) => {
  try {
    const { id, itemId } = req.params;
    const { item_status } = req.body;
    const data = await updateOrderItemStatusService({ id, itemId, item_status, user: req.user });
    successUpdate({ res, data });
  } catch (error) {
    return next(error);
  }
};

export const addOrderPayments = async (req, res, next) => {
  try {
    const data = await addOrderPaymentsService({
      id: req.params.id,
      payments: req.body.payments,
      user: req.user,
    });
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const cancelOrderByStaff = async (req, res, next) => {
  try {
    const data = await cancelOrderByStaffService({
      id: req.params.id,
      reason: req.body.reason,
      user: req.user,
    });
    successUpdate({ res, data });
  } catch (err) {
    next(err);
  }
};

export const refundOrder = async (req, res, next) => {
  try {
    const { refund_type, amount, method, reason, items } = req.body;
    const data = await refundOrderService({
      id: req.params.id,
      refund_type,
      amount,
      method,
      reason,
      items,
      user: req.user,
    });
    successCreate({ res, data });
  } catch (err) {
    next(err);
  }
};
