import { Application, Request, Response } from "express";

import { logger } from "../utils/logger/logger";
import { transaksiRouter } from "../transaksi/route/route";
import { userRouter } from "../user/route/route";
import { dashboardRouter } from "../dashboard/route/route";
import { imageHandler } from "../utils/image-handler";
import cors from "cors"
import { authRouter } from "../auth/route/route";
import { authMiddleware } from "../utils/auth-handler";
import cookieParser from "cookie-parser";

const namespace = "/api"

export const registerRoutes = (app: Application) => {

  app.use(cors({
    origin: ['http://localhost:3000'],
    credentials: true
  }))
  app.use(cookieParser());
  // Health check
  app.get("/", (req: Request, res: Response) => {
    logger.info("Root endpoint accessed");
    res.json({ message: "API is running", timestamp: new Date() });
  });

  app.get("/api/health", (req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.use("/images/:filename", imageHandler);

  // Register route modules
  app.use(namespace, authRouter);

  app.use(namespace, authMiddleware)
  app.use(namespace, transaksiRouter);
  app.use(namespace, userRouter);
  app.use(namespace, dashboardRouter);

  // 404 handler
  app.use((req: Request, res: Response) => {
    logger.warn(`404 - Route not found: ${req.method} ${req.path}`);
    res.status(404).json({
      error: "Not Found",
      path: req.path,
      method: req.method,
    });
  });
};