import { DataTypes } from "sequelize";
import { sequelize } from "../connection.js";

export const orderDetailsModel = sequelize.define(
  "order_details",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    order_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    product_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    product_size_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    discount_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    product_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    size_name: {
      type: DataTypes.STRING(55),
      allowNull: true,
    },
    product_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    total_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    has_discount: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    kitchen_station_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    item_status: {
      type: DataTypes.ENUM("pending", "preparing", "ready"),
      defaultValue: "pending",
      allowNull: false,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["order_id"] },
      { fields: ["kitchen_station_id"] },
      { fields: ["product_id"] },
    ],
  },
);
