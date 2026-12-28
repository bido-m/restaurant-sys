import { Router } from "express";
import * as user from "./user.controller.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import { updateUserSchema, changeBranchSchema } from "./user.validation.js";
import { uuidParamSchema } from "../../utils/validationHelpers.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";

const router = Router();
const validateUserId = validationMiddle(uuidParamSchema("id", "User ID"));

router.get("/profile",apiAuth,authentication,authorization(["owner","branch_manager","cashier","kitchen"]),user.profile);
router.get("/",apiAuth,authentication,authorization(["owner"]),user.getAll);
router.route("/:id")
.get(apiAuth,authentication,authorization(["owner"]),validateUserId,user.getOne)
.put(apiAuth,authentication,authorization(["owner","branch_manager"]),validationMiddle(updateUserSchema),user.update)
.delete(apiAuth,authentication,authorization(["owner"]),validateUserId,user.remove);
router.patch("/:id/change-branch",apiAuth,authentication,authorization(["owner"]),validationMiddle(changeBranchSchema),user.changeBranch);

export default router;
