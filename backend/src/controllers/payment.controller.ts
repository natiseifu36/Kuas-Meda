// backend/src/controllers/payment.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import dayjs from "dayjs";


export const getPaymentsDashboard = async (req: Request, res: Response) => {
  try {
    const role = (req as any).user?.role;
    const userId = (req as any).user?.id;

    // Start of today
    const startOfToday = dayjs().startOf("day").toDate();

    // Fetch fields based on role
    let fields;
    if (role === "Admin") {
      fields = await prisma.field.findMany({ include: { owner: true } });
    } else if (role === "Owner") {
      fields = await prisma.field.findMany({
        where: { ownerId: userId },
        include: { owner: true },
      });
    } else {
      return res.status(403).json({ message: "Invalid role" });
    }

    // Compute payments per field
    const fieldPayments = await Promise.all(
      fields.map(async (field) => {
        const total = await prisma.booking.aggregate({
          _sum: { totalPrice: true },
          where: { fieldId: field.id },
        });

        const today = await prisma.booking.aggregate({
          _sum: { totalPrice: true },
          where: { fieldId: field.id, createdAt: { gte: startOfToday } },
        });

        return {
          id: field.id,
          name: field.field_name,
          location: field.field_location,
          totalIncome: total._sum.totalPrice || 0,
          todayIncome: today._sum.totalPrice || 0,
          owner: { id: field.owner.id, name: field.owner.full_name },
          vat: ((total._sum.totalPrice || 0) * 0.15).toFixed(2),
          serviceFee: ((total._sum.totalPrice || 0) * 0.1).toFixed(2),
          extra25: ((total._sum.totalPrice || 0) * 0.25).toFixed(2),
        };
      }),
    );

    res.json(fieldPayments);
  } catch (error) {
    console.error("Error fetching payments dashboard:", error);
    res.status(500).json({ message: "Failed to fetch payments" });
  }
};
