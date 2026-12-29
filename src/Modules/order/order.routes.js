import { Router } from "express";
import {
  createOrder,
  getAllOrders,
  getOneOrder,
  updateStatus,
  updatePaymentStatus,
  previewOrder,
  updateOrderItemStatus,
  addOrderPayments,
  cancelOrderByStaff,
  refundOrder,
} from "./order.controller.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import { uuidParamSchema } from "../../utils/validationHelpers.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import {
  createOrderSchema,
  getOrdersQuerySchema,
  updateOrderStatusSchema,
  previewOrderSchema,
} from "./order.validation.js";

const router = Router();
const validateOrderId = validationMiddle(uuidParamSchema("id", "Order ID"));
const staffAccess = [
  apiAuth,
  authentication,
  authorization(["owner", "branch_manager", "cashier", "kitchen"]),
];
const cashierAccess = [
  apiAuth,
  authentication,
  authorization(["owner", "branch_manager", "cashier"]),
];
const managerAccess = [
  apiAuth,
  authentication,
  authorization(["owner", "branch_manager"]),
];

// Create Order (Public/Customer or In-branch with apiAuth)
router.post("/preview", apiAuth, validationMiddle(previewOrderSchema), previewOrder);
router.post("/", apiAuth, validationMiddle(createOrderSchema), createOrder);

router.get(
  "/",
  ...staffAccess,
  validationMiddle(getOrdersQuerySchema),
  getAllOrders,
);

router.get("/:id", ...staffAccess, validateOrderId, getOneOrder);

router.patch(
  "/:id/status",
  ...staffAccess,
  validationMiddle(updateOrderStatusSchema),
  updateStatus,
);
router.patch(
  "/:id",
  ...staffAccess,
  validationMiddle(updateOrderStatusSchema),
  updateStatus,
);

router.patch(
  "/:id/payment-status",
  ...cashierAccess,
  updatePaymentStatus,
);

router.patch("/:id/items/:itemId/status", ...staffAccess, updateOrderItemStatus);

router.post("/:id/payments", ...cashierAccess, addOrderPayments);

router.post("/:id/cancel", ...managerAccess, cancelOrderByStaff);

router.post("/:id/refund", ...managerAccess, refundOrder);

export default router;
