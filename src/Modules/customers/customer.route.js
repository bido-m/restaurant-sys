import { Router } from "express";
import * as customer from "./customer.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { authentication } from "../../middleware/authentication.middle.js";

const router = Router();

router.route("/").get(apiAuth, authentication, authorization(["owner","branch_manager","cashier"]), customer.getAll);

router.route("/vip").get(apiAuth, authentication, authorization(["owner","branch_manager","cashier"]), customer.getAllVip);

router.route("/:id").get(apiAuth, authentication, authorization(["owner","branch_manager","cashier"]), customer.getOne);

export default router;
