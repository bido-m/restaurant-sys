import { Router } from "express";
import * as sales from "./sales.controller.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import { getSalesSchema } from "./sales.validation.js";

const router = Router();

const managerAccess = [
  apiAuth,
  authentication,
  authorization(["owner", "branch_manager"]),
];

router.get(
  "/",
  ...managerAccess,
  validationMiddle(getSalesSchema),
  sales.salesController,
);

export default router;