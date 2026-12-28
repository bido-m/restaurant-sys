import { DataTypes } from "sequelize";
import { sequelize } from "../connection.js";

export const orderPaymentModel = sequelize.define(
  "order_payment",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    order_id: { type: DataTypes.UUID, allowNull: false },
    shift_id: { type: DataTypes.UUID, allowNull: true },
    created_by: { type: DataTypes.UUID, allowNull: true },
    method: { type: DataTypes.ENUM("cash", "card", "wallet", "instapay"), allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    reference_number: { type: DataTypes.STRING(100), allowNull: true },
    status: { type: DataTypes.ENUM("paid", "refunded"), defaultValue: "paid", allowNull: false },
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["shift_id"] },
      { fields: ["order_id"] },
    ],
  },
);