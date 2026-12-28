import { DataTypes } from "sequelize";
import { sequelize } from "../connection.js";

export const cashierShiftModel = sequelize.define(
  "cashier_shift",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    branch_id: { type: DataTypes.UUID, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.ENUM("open", "closed"), defaultValue: "open", allowNull: false },
    opened_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, allowNull: false },
    closed_at: { type: DataTypes.DATE, allowNull: true },
    opening_cash: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },

    expected_cash: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    actual_cash: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    cash_difference: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_cash_sales: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_card_sales: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_wallet_sales: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_instapay_sales: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_cash_refunds: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_expenses: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_withdrawals: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_deposits: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    close_note: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["user_id", "status"] },
      { fields: ["branch_id", "opened_at"] },
    ],
  },
);