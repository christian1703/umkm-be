import express from "express";
import { applyMiddleware } from "./middleware";
import { registerRoutes } from "./router";

const app = express();

// Apply middleware
applyMiddleware(app);

// Register routes
registerRoutes(app);

export default app;