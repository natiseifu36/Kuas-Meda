// backend/server.ts
import "dotenv/config";
import express from "express";
import cors from "cors";
import registerRoutes from "./src/routes/register.routes";
import authRoutes from "./src/routes/auth.routes";
import adminRoutes from "./src/routes/admin.routes";
import { authMiddleware } from "./src/middlewares/auth.middleware";
import { changePasswordController } from "./src/controllers/changePassword.controller";
import fieldRoutes from "./src/routes/fieldRoutes";
import ownerRoutes from "./src/routes/owner.routes";
import agentRoutes from "./src/routes/agent.routes";
import slotRoutes from "./src/routes/slot.routes";
import publicRoutes from "./src/routes/publicRoutes"
import bookingRoutes from "./src/routes/booking.routes";
import issueRoutes from "./src/routes/issue.routes";
import paymentRoutes from "./src/routes/payment.routes";


const app = express();
const PORT = process.env.PORT || 5000; 

// CORS configuration
app.use(
  cors({
    origin: "http://localhost:5173", // frontend origin
    credentials: true, // allow cookies/auth headers
  }),
);

app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({ message: "API is running 🚀" });
});

// Routes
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



// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
