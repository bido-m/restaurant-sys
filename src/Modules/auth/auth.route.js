import { Router } from "express";
import * as auth from "./auth.controller.js";
import { validationMiddle } from "../../middleware/validation.middle.js";
import { registerSchema, loginSchema } from "./auth.validation.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { userModel } from "../../DB/Models/user.model.js";
import { AppError } from "../../utils/AppError.js";

const router = Router();

const authorizeRegister = async (req, res, next) => {
  try {
    const adminCount = await userModel.count({ where: { role: "owner" } });
    if (adminCount === 0) {
      if (req.body?.role !== "owner") {
        return next(new AppError(403, "Initial setup must register an admin account first"));
      }
      return next();
    }

    return authentication(req, res, (authErr) => {
      if (authErr) return next(authErr);
      return authorization(["owner"])(req, res, next);
    });
  } catch (error) {
    return next(error);
  }
};

router.post(
  "/register",
  apiAuth,
  authorizeRegister,
  validationMiddle(registerSchema),
  auth.register,
);
router.post("/login", apiAuth, validationMiddle(loginSchema), auth.login);

export default router;
