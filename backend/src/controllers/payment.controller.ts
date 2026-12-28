// backend/src/controllers/payment.controller.ts
import { Request, Response } from "express";
import * as paymentService from "../services/payment.service";

// Get all payments
export const getPayments = async (req: Request, res: Response) => {
  try {
    const user = (req as Request & { user?: { id: string; role: string } }).user;
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    const ownerId = user.role === "Owner" ? user.id : undefined;
    const payments = await paymentService.getAllPayments(req.query, ownerId);
    res.json(payments);
  } catch (err: any) {
    res
      .status(500)
      .json({ message: err.message || "Failed to fetch payments" });
  }
};
 
// Get dashboard summary
export const getPaymentsDashboard = async (req: Request, res: Response) => {
  try {
    const data = await paymentService.getDashboardData();
    res.json(data);
  } catch (err: any) {
    res
      .status(500)
      .json({ message: err.message || "Failed to fetch dashboard data" });
  }
};

// Confirm payment
export const confirmPayment = async (req: Request, res: Response) => {
  try {
    const paymentId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    const result = await paymentService.confirmPaymentById(paymentId);
    res.json(result);
  } catch (err: any) {
    res
      .status(400)
      .json({ message: err.message || "Failed to confirm payment" });
  }
};

// Fail payment
export const failPayment = async (req: Request, res: Response) => {
  try {
    const paymentId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    const result = await paymentService.failPaymentById(paymentId);
    res.json(result);
  } catch (err: any) {
    res
      .status(500)
      .json({ message: err.message || "Failed to update payment" });
  }
};

// Create payment
export const createPayment = async (req: Request, res: Response) => {
  try {
    const payment = await paymentService.createPayment(req.body);
    res.status(201).json(payment);
  } catch (err: any) {
    res
      .status(500)
      .json({ message: err.message || "Failed to create payment" });
  }
}; 
