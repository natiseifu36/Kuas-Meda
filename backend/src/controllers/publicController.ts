// backend/src/controllers/publicController.ts

import { Request, Response } from "express";
import { getAvailableFields } from "../services/publicService";
import prisma from "../config/prisma";

/**
 * GET /api/public/available-fields
 * Query params:
 *  - date (required)
 *  - time (optional)
 */
export const availableFields = async (req: Request, res: Response) => {
  try {
    const { date, time } = req.query;

    if (!date) {
      return res.status(400).json({
        message: "Date is required",
      });
    }

    const fields = await getAvailableFields(
      date as string,
      time as string | undefined,
    );

    res.json(fields);
  } catch (error) {
    console.error("Error fetching available fields:", error);

    res.status(500).json({
      message: "Failed to fetch available fields",
    });
  }
};

/**
 * GET /api/public/available-slots
 * Query params:
 *  - fieldId
 *  - date
 */
export const availableSlots = async (req: Request, res: Response) => {
  try {
    const { fieldId, date } = req.query;

    if (!fieldId || !date) {
      return res.status(400).json({
        message: "fieldId and date are required",
      });
    }

    const startOfDay = new Date(date as string);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date as string);
    endOfDay.setHours(23, 59, 59, 999);

    const now = new Date();

    // If the selected date is today, only show future slots
    const minTime =
      startOfDay.toDateString() === now.toDateString() ? now : startOfDay;

    const slots = await prisma.slot.findMany({
      where: {
        fieldId: fieldId as string,
        startTime: {
          gte: minTime, // exclude past/missed slots
          lte: endOfDay,
        },
        userId: null, // available only
      },
      orderBy: {
        startTime: "asc",
      },
    });

    res.json(slots);
  } catch (error) {
    console.error("Error fetching available slots:", error);

    res.status(500).json({
      message: "Failed to fetch available slots",
    });
  }
};