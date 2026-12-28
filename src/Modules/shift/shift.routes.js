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
const access = [
  apiAuth,
  authentication,
  authorization(["owner", "branch_manager", "cashier"]),
];

router.post("/open", ...access, validationMiddle(openShiftSchema), openShift);
router.get("/current", ...access, getCurrentShift);
router.get("/", ...access, validationMiddle(getShiftsQuerySchema), getShifts);
router.post("/:id/close", ...access, validationMiddle(closeShiftSchema), closeShift);
router.get("/:id/report", ...access, validationMiddle(shiftIdSchema), getShiftReport);
router.post("/:shiftId/movements", ...access, validationMiddle(addMovementSchema), addMovement);
router.get("/:shiftId/movements", ...access, validationMiddle(shiftParamSchema), getMovements);

export default router;
