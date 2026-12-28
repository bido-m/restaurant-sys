import {
  getOverviewService,
  getRevenueChartService,
  getOrdersChartService,
  getTopProductsService,
  getRecentActivitiesService,
} from "./analytics.service.js";
import { successFetch } from "../../services/success.response.js";

export const getOverview = async (req, res, next) => {
  try {
    const data = await getOverviewService(req.user, req.query);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getRevenueChart = async (req, res, next) => {
  try {
    const data = await getRevenueChartService(req.user, req.query);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getOrdersChart = async (req, res, next) => {
  try {
    const data = await getOrdersChartService(req.user, req.query);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getTopProducts = async (req, res, next) => {
  try {
    const data = await getTopProductsService(req.user, req.query);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};

export const getRecentActivities = async (req, res, next) => {
  try {
    const data = await getRecentActivitiesService(req.user, req.query);
    successFetch({ res, data });
  } catch (err) {
    next(err);
  }
};
