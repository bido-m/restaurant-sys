import { DataTypes } from "sequelize";
import { sequelize } from "../connection.js";

export const refundModel = sequelize.define(
  "refund",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    order_id: { type: DataTypes.UUID, allowNull: false },
    shift_id: { type: DataTypes.UUID, allowNull: true },
    approved_by: { type: DataTypes.UUID, allowNull: false },
    refund_type: { type: DataTypes.ENUM("full", "partial"), allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    method: { type: DataTypes.ENUM("cash", "card", "wallet", "instapay"), allowNull: false },
    reason: { type: DataTypes.STRING(255), allowNull: false },
    items: { type: DataTypes.JSONB, allowNull: true }, // [{ order_detail_id, quantity, amount }]
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["shift_id"] },
      { fields: ["order_id"] },
    ],
  },
);