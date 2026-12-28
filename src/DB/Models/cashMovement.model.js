import { DataTypes } from "sequelize";
import { sequelize } from "../connection.js";

export const cashMovementModel = sequelize.define(
  "cash_movement",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    shift_id: { type: DataTypes.UUID, allowNull: false },
    branch_id: { type: DataTypes.UUID, allowNull: false },
    created_by: { type: DataTypes.UUID, allowNull: false },
    type: { type: DataTypes.ENUM("expense", "withdrawal", "deposit"), allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    reason: { type: DataTypes.STRING(255), allowNull: false },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["shift_id"] },
    ],
  },
);