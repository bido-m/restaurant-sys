import { Router } from "express";
import {
  createStation,
  getStations,
  updateStation,
  toggleStation,
} from "./kitchenStation.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import {
  createStationSchema,
  getStationsQuerySchema,
  stationIdSchema,
  updateStationSchema,
} from "./kitchenStation.validation.js";

const router = Router();
const access = [apiAuth, authentication, authorization(["owner", "branch_manager"])];

router.post("/", ...access, validationMiddle(createStationSchema), createStation);
router.get("/", apiAuth, authentication, authorization(["owner", "branch_manager", "kitchen"]), validationMiddle(getStationsQuerySchema), getStations);
router.put("/:id", ...access, validationMiddle(updateStationSchema), updateStation);
router.patch("/:id/toggle", ...access, validationMiddle(stationIdSchema), toggleStation);

export default router;
