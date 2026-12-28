import { DataTypes } from "sequelize";
import { sequelize } from "../connection.js";

export const customerModel = sequelize.define("customer", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    full_name: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    is_vip:{
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    timestamps: true,
    indexes: [
        { fields: ["phone"] },
        { fields: ["is_vip"] },
    ],
});