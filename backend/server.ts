// backend/server.ts
import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";

// Routes
import registerRoutes from "./src/routes/register.routes";
import authRoutes from "./src/routes/auth.routes";
import adminRoutes from "./src/routes/admin.routes";
import ownerRoutes from "./src/routes/owner.routes";
import agentRoutes from "./src/routes/agent.routes";
import fieldRoutes from "./src/routes/fieldRoutes";
import slotRoutes from "./src/routes/slot.routes";
import publicRoutes from "./src/routes/publicRoutes";
import bookingRoutes from "./src/routes/booking.routes";
import issueRoutes from "./src/routes/issue.routes";
import paymentRoutes from "./src/routes/payment.routes";
import employeeRoutes from "./src/routes/employee.routes";

// Controllers
import { changePasswordController } from "./src/controllers/changePassword.controller";

// Middleware
import { authMiddleware } from "./src/middlewares/auth.middleware";
import { seedTestData } from "./src/scripts/seed-test-data";
import { runTestSmokeChecks } from "./src/scripts/test-smoke-checks";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// ====================
// Middleware
// ====================
// FRONTEND_URL accepts one origin or a comma-separated list. Normalize URLs so
// a trailing slash in Render configuration does not cause a false CORS rejection.
const configuredOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((value) => {
    try {
      return new URL(value.trim()).origin;
    } catch {
      return null;
    }
  })
  .filter((value): value is string => Boolean(value));

const allowedOrigins = new Set([
  ...configuredOrigins,
  "https://kuas-meda.netlify.app",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://192.168.1.3:5173",
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      // Allow this site's own HTTPS Netlify deploy-preview and branch URLs.
      // Do not use a broad *.netlify.app wildcard.
      let isKuasMedaNetlifyPreview = false;
      try {
        const parsedOrigin = new URL(origin);
        isKuasMedaNetlifyPreview =
          parsedOrigin.protocol === "https:" &&
          parsedOrigin.hostname.endsWith("--kuas-meda.netlify.app");
      } catch {
        isKuasMedaNetlifyPreview = false;
      }

      if (isKuasMedaNetlifyPreview) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
app.use(express.json());

// ====================
// Health Check
// ====================
app.get("/", (req: Request, res: Response) => {
  res.json({ message: "API is running 🚀" });
});

// ====================
// Routes
// ====================
app.use("/api", registerRoutes);
app.use("/api/auth", authRoutes);

app.use("/api/admin", adminRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api/agent", agentRoutes);

app.post("/api/change-password", authMiddleware, changePasswordController);

app.use("/api/fields", fieldRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/employee", employeeRoutes);

// ====================
// Global Error Handler
// ====================
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Global Error:", err);
  res
    .status(err.status || 500)
    .json({ message: err.message || "Internal Server Error" });
});

// ====================
// Start Server
// ====================
async function startServer() {
  if (process.env.NODE_ENV === "test" && process.env.KUAS_MEDA_TEST_MODE === "true") {
    await seedTestData();
    await runTestSmokeChecks();
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ Server running on port ${PORT}`);
  });
}

void startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
