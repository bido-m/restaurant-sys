import { Router } from "express";
import {
  openShift,
  getCurrentShift,
  getShifts,
  closeShift,
  getShiftReport,
  addMovement,
  getMovements,
} from "./shift.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";

const router = Router();
const access = [apiAuth, authentication, authorization(["owner", "branch_manager", "cashier", "kitchen"])];

router.post("/open", ...access, openShift);
router.get("/current", ...access, getCurrentShift);
router.get("/", ...access, getShifts);
router.post("/:id/close", ...access, closeShift);
router.get("/:id/report", ...access, getShiftReport);
router.post("/:shiftId/movements", ...access, addMovement);
router.get("/:shiftId/movements", ...access, getMovements);

export default router;
