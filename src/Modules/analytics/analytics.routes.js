import { Router } from "express";
import {
  getOverview,
  getRevenueChart,
  getOrdersChart,
  getTopProducts,
  getRecentActivities,
} from "./analytics.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import { analyticsQuerySchema } from "./analytics.validation.js";

const router = Router();
const access = [apiAuth, authentication, authorization(["owner", "branch_manager"])];

router.get("/overview", ...access, validationMiddle(analyticsQuerySchema), getOverview);
router.get("/revenue-chart", ...access, validationMiddle(analyticsQuerySchema), getRevenueChart);
router.get("/orders-chart", ...access, validationMiddle(analyticsQuerySchema), getOrdersChart);
router.get("/top-products", ...access, validationMiddle(analyticsQuerySchema), getTopProducts);
router.get("/recent-activities", ...access, validationMiddle(analyticsQuerySchema), getRecentActivities);

export default router;
