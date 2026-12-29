import { Router } from "express";
import {
  openShift,
  getCurrentShift,
  getShifts,
  addMovement,
  getMovements,
  closeShift,
  getShiftReport,
} from "./shift.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import {
  addMovementSchema,
  closeShiftSchema,
  getShiftsQuerySchema,
  openShiftSchema,
  shiftIdSchema,
  shiftParamSchema,
} from "./shift.validation.js";

const router = Router();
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

router.post("/open", ...cashierAccess, validationMiddle(openShiftSchema), openShift);
router.get("/current", ...cashierAccess, getCurrentShift);
router.get("/", ...managerAccess, validationMiddle(getShiftsQuerySchema), getShifts);
router.post("/:id/close", ...cashierAccess, validationMiddle(closeShiftSchema), closeShift);
router.get("/:id/report", ...managerAccess, validationMiddle(shiftIdSchema), getShiftReport);
router.post("/:shiftId/movements", ...cashierAccess, validationMiddle(addMovementSchema), addMovement);
router.get("/:shiftId/movements", ...cashierAccess, validationMiddle(shiftParamSchema), getMovements);

export default router;
