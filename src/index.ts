import "reflect-metadata";
import dotenv from "dotenv";
import app from "./app/app";
import { AppDataSource } from "./postgres/data-source";
import { logger } from "./utils/logger/logger";

dotenv.config();

const PORT = process.env.PORT || 3000;

// Initialize database and start server
const startServer = async () => {
  try {
    await AppDataSource.initialize();
    logger.info("Database connected successfully");

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

// Global error handlers
process.on("uncaughtException", (error) => {
  logger.fatal("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("SIGTERM received, closing server gracefully");
  await AppDataSource.destroy();
  process.exit(0);
});

startServer();