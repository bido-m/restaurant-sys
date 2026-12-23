import { orderModel } from "../../DB/Models/order.model.js";
import { customerModel } from "../../DB/Models/customer.model.js";
import { orderDetailsModel } from "../../DB/Models/orderDetails.model.js";

export const getSales = async (branchId) => {
  const sales = await orderModel.findAll({
    where: {
      order_status: "completed",
      payment_status: "paid",
      ...(branchId && { branch_id: branchId }),
    },
    include: [
      {
        model: customerModel,
        as: "customer",
        attributes: ["id", "full_name", "phone"],
      },
      {
        model: orderDetailsModel,
        as: "orderDetails",
      },
    ],
    order: [["createdAt", "DESC"]],
  });

  return sales;
};