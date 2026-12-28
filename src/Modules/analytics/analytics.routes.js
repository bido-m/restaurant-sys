import { Router } from "express";
import {
  getOverview,
  getRevenueChart,
  getTopProducts,
  getRecentActivities,
} from "./analytics.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";

const router = Router();
const access = [apiAuth, authentication, authorization(["owner", "branch_manager"])];

router.get("/overview", ...access, getOverview);
router.get("/revenue-chart", ...access, getRevenueChart);
router.get("/top-products", ...access, getTopProducts);
router.get("/recent-activities", ...access, getRecentActivities);

export default router;