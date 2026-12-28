import { DataTypes } from "sequelize";
import { sequelize } from "../connection.js";

export const orderModel = sequelize.define(
  "order",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tracking_code: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    source: {
      type: DataTypes.ENUM(
        "web",
        "whatsapp",
        "messenger",
        "instagram",
        "in_branch",
      ),
      defaultValue: "web",
      allowNull: false,
    },
    branch_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    order_type: {
      type: DataTypes.ENUM("delivery", "pickup"),
      allowNull: false,
    },
    full_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    reserve_phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    address_details: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    delivery_zone_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    kitchen_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    order_status: {
      type: DataTypes.ENUM(
        "received",
        "in preparation",
        "out for delivery",
        "delivered",
        "ready",
        "completed",
        "cancelled",
      ),
      defaultValue: "received",
      allowNull: false,
    },
    shift_id: { type: DataTypes.UUID, allowNull: true },
    payment_status: {
      type: DataTypes.ENUM("unpaid", "partial", "paid", "refunded"),
      defaultValue: "unpaid",
      allowNull: false,
    },
    cancelled_by: { type: DataTypes.UUID, allowNull: true },
    cancel_reason: { type: DataTypes.STRING(255), allowNull: true },
    cancelled_at: { type: DataTypes.DATE, allowNull: true },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    discount_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    delivery_fee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    total_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["tracking_code"] },
      { fields: ["phone"] },
      { fields: ["customer_id"] },
      { fields: ["branch_id", "createdAt"] },
      { fields: ["order_status", "createdAt"] },
      { fields: ["shift_id"] },
    ],
  },
);
