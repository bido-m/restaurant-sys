import express from "express";
import { DBconn } from "./src/DB/connection.js";
import "dotenv/config";
import { setupRelation } from "./src/DB/run.js";
import * as allRouter from "./src/index.route.js";
import { globalError } from "./src/middleware/globalError.middle.js";
import apiAuth from "./src/middleware/apiAuth.middelware.js";
import { validationMiddle } from "./src/middleware/validation.middle.js";
import categoryController from "./src/Modules/category/category.controller.js";
import categoryValidation from "./src/Modules/category/category.validation.js";
import { config } from "dotenv";
config();

const app = express();
setupRelation();
await DBconn();
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use("/hakonamatata/auth", allRouter.authRouter);
app.use("/hakonamatata/branch", allRouter.branchRouter);
app.use("/hakonamatata/delivery", allRouter.deliveryZoneRouter);
app.use("/hakonamatata/user", allRouter.userRouter);
app.use("/hakonamatata/addition", allRouter.additionRouter);
app.use("/hakonamatata/category", allRouter.categoryRouter);
app.use("/hakonamatata/discount", allRouter.discountRouter);
app.use("/hakonamatata/product", allRouter.productRouter);
app.use("/hakonamatata/size", allRouter.sizeRouter);
app.use("/hakonamatata/order", allRouter.orderRouter);
app.use("/hakonamatata/ai", allRouter.aiRouter);
app.use("/hakonamatata/channels", allRouter.channelRouter);
app.use("/hakonamatata/webhooks", allRouter.metaWebhookRouter);
app.use("/hakonamatata/customers", allRouter.customerRouter);
app.use("/hakonamatata/sales", allRouter.salesRouter);
app.use("/hakonamatata/kitchen-stations", allRouter.kitchenStationRouter);
app.use("/hakonamatata/shifts", allRouter.shiftRouter);
app.use("/hakonamatata/analytics", allRouter.analyticsRouter);
app.use("/hakonamatata/complaints", allRouter.complaintRouter);
app.get(
  "/menu",
  apiAuth,
  validationMiddle(categoryValidation.fullMenuSchema),
  categoryController.getFullMenu,
);
app.get("/", (req, res) => {
  return res.status(200).json({
    succses: true,
    message: "Server Running",
  });
});
app.use(globalError);
if (!process.env.VERCEL) {
  app.listen(3000, () => {
    console.log("Server Is Running....");
  });
}
export default app;
