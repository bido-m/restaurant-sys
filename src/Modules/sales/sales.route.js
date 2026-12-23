import { Router } from "express";
import * as sales from "./sales.controller.js";

const router = Router();

router.get("/", sales.salesController);

export default router;