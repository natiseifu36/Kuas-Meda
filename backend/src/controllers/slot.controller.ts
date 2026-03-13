import { Request, Response } from "express";
import prisma from "../config/prisma";

export const getSlotsByDate = async (req: Request, res: Response) => {
  try {
    const date = req.query.date as string;
    const fieldId = req.query.fieldId as string;

    if (!date || !fieldId) {
      return res.status(400).json({ message: "date and fieldId are required" });
    }

    const startOfDay = new Date(date);
    const endOfDay = new Date(date);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const slots = await prisma.slot.findMany({
      where: {
        fieldId,
        startTime: { gte: startOfDay, lt: endOfDay },
      },
      orderBy: { startTime: "asc" },
    });

    res.json(slots);
  } catch (error) {
    console.error("Slot fetch error:", error);
    res.status(500).json({ message: "Error fetching slots" });
  }
};
