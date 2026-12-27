import { Router } from "express";
import { createStation, getStations, updateStation, toggleStation } from "./kitchenStation.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";

const router = Router();
const access = [apiAuth, authentication, authorization(["admin", "branch_manager"])];

router.post("/", ...access, createStation);
router.get("/", ...access, getStations);
router.put("/:id", ...access, updateStation);
router.patch("/:id/toggle", ...access, toggleStation);

export default router;
