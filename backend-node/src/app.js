import express from "express";
import cors from "cors";

import transportationRoutes from "./routes/transportationRoutes.js";

const app = express();

// Middlewares
app.use(cors());

app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    status: "success",
    service: "orbit-node-backend",
    message: "Node.js Backend is running.",
  });
});

// API Routes
app.use("/api/v1/transportation", transportationRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: `Route ${req.originalUrl} not found.`,
  });
});

// Global error handler
app.use((error, req, res, next) => {
  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    status: "error",
    message: error.message || "Internal Server Error.",
    ...(error.details && { details: error.details }),
  });
});

export default app;
