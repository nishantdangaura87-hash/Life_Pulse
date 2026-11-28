import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import { initDb } from "./src/config/initDb.js";
import { corsMiddleware } from "./src/middleware/cors.js";
import { logger } from "./src/middleware/logger.js";
import { protect } from "./src/middleware/authMiddleware.js";
import { notFound } from "./src/middleware/notFound.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import authRoutes from "./src/routes/authRoutes.js";
import dashboardRoutes from "./src/routes/dashboardRoutes.js";
import compatibilityRoutes from "./src/routes/compatibilityRoutes.js";
import inventoryRoutes from "./src/routes/inventoryRoutes.js";
import donorRoutes from "./src/routes/donorRoutes.js";
import requestRoutes from "./src/routes/requestRoutes.js";
import transferRoutes from "./src/routes/transferRoutes.js";

const app = express();
const PORT = Number(process.env.PORT) || 8001;

app.use(corsMiddleware);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(logger);

app.get("/", (req, res) => {
  res.send("LifePulse Blood Bank Backend says hello");
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "lifepulse-backend",
    message: "Server is healthy",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", protect, dashboardRoutes);
app.use("/api/compatibility", protect, compatibilityRoutes);
app.use("/api/inventory", protect, inventoryRoutes);
app.use("/api/donors", protect, donorRoutes);
app.use("/api/requests", protect, requestRoutes);
app.use("/api/transfers", protect, transferRoutes);

app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`LifePulse server running on ${PORT}`);
    });
  } catch (error) {
    console.error("Could not start LifePulse server", error.message);
    process.exit(1);
  }
}

start();
