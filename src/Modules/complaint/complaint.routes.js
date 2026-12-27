import { Router } from "express";
import {
  createComplaint,
  getComplaints,
  trackComplaint,
  updateComplaint,
} from "./complaint.controller.js";
import {
  createComplaintSchema,
  getComplaintsQuerySchema,
  trackComplaintQuerySchema,
  updateComplaintSchema,
} from "./complaint.validation.js";
import apiAuth from "../../middleware/apiAuth.middelware.js";
import { authentication } from "../../middleware/authentication.middle.js";
import { authorization } from "../../middleware/authorization.middle.js";
import { validationMiddle } from "../../middleware/validation.middle.js";

const router = Router();

const managerAccess = [
  apiAuth,
  authentication,
  authorization(["admin", "branch_manager"]),
];


router.post(
  "/",
  apiAuth,
  validationMiddle(createComplaintSchema),
  createComplaint,
);


router.get(
  "/",
  ...managerAccess,
  validationMiddle(getComplaintsQuerySchema),
  getComplaints,
);


router.get(
  "/track",
  ...managerAccess,
  validationMiddle(trackComplaintQuerySchema),
  trackComplaint,
);


router.patch(
  "/:id",
  ...managerAccess,
  validationMiddle(updateComplaintSchema),
  updateComplaint,
);

export default router;