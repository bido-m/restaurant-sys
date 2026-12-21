import { Sequelize } from "sequelize";
import pg from "pg";
import "dotenv/config";

const IS_SERVERLESS = Boolean(process.env.VERCEL);
const DEFAULT_POOL_MAX = IS_SERVERLESS ? 5 : 20;

export const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  dialectModule: pg,
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: true,
    },
  },
  pool: {
    max: Number(process.env.DB_POOL_MAX ?? DEFAULT_POOL_MAX),
    min: 0,
    idle: IS_SERVERLESS ? 5000 : 10000,
    acquire: 20000,
  },
  logging: false,
});

export const DBconn = async () => {
  try {
    await sequelize.authenticate();
    console.log("DB Authenticated Successfully");
  } catch (err) {
    console.error("Failed to connect or sync DB:", err);
  }
};
