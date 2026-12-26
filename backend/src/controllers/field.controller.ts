// backend/src/controllers/field.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { numberToHour } from "../config/number_to_hour";

/**
 * Unified GET fields endpoint for admin & owner
 */
export const getFields = async (
  req: Request & { user?: { id: string; role: string } },
  res: Response,
) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });

    const role = req.user.role.toLowerCase(); // normalize

    let fields;
    if (role === "admin") {
      fields = await prisma.field.findMany({ include: { owner: { select: { id: true, full_name: true, email: true, phone: true, approval: true } } } });
    } else if (role === "owner") {
      fields = await prisma.field.findMany({ where: { ownerId: req.user.id } });
    } else {
      return res.status(403).json({ message: "Forbidden" });
    }

    res.json(fields);
  } catch (error) {
    console.error("Error fetching fields:", error);
    res.status(500).json({ message: "Failed to fetch fields" });
  }
};

// Admin: CREATE field
export const createField = async (req: Request, res: Response) => {
  try {
    const {
      ownerId,
      field_name,
      field_location,
      field_latitude,
      field_longitude,
      opening_hour,
      closing_hour,
      break_start_hour,
      break_end_hour,
      size,
      price,
    } = req.body;

    const opening_time = numberToHour(opening_hour);
    const closing_time = numberToHour(closing_hour);
    const break_start = break_start_hour
      ? numberToHour(break_start_hour)
      : null;
    const break_end = break_end_hour ? numberToHour(break_end_hour) : null;

    const field = await prisma.field.create({
      data: {
        ownerId,
        field_name,
        field_location,
        field_latitude,
        field_longitude,
        opening_time,
        closing_time,
        break_start,
        break_end,
        size,
        price,
      },
    });

    res.status(201).json({ message: "Field created", field });
  } catch (error) {
    console.error("Error creating field:", error);
    res.status(500).json({ message: "Failed to create field" });
  }
};

// Admin: UPDATE field
export const updateField = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const {
      field_name,
      field_location,
      field_latitude,
      field_longitude,
      opening_hour,
      closing_hour,
      break_start_hour,
      break_end_hour,
      size,
      price,
    } = req.body;

    const updatedField = await prisma.field.update({
      where: { id },
      data: {
        field_name,
        field_location,
        field_latitude,
        field_longitude,
        opening_time: opening_hour ? numberToHour(opening_hour) : undefined,
        closing_time: closing_hour ? numberToHour(closing_hour) : undefined,
        break_start: break_start_hour
          ? numberToHour(break_start_hour)
          : undefined,
        break_end: break_end_hour ? numberToHour(break_end_hour) : undefined,
        size,
        price,
      },
    });

    res.json({ message: "Field updated", field: updatedField });
  } catch (error) {
    console.error("Error updating field:", error);
    res.status(500).json({ message: "Failed to update field" });
  }
};

// Admin: DELETE field
export const deleteField = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    await prisma.field.delete({ where: { id } });
    res.json({ message: "Field deleted" });
  } catch (error) {
    console.error("Error deleting field:", error);
    res.status(500).json({ message: "Failed to delete field" });
  }
};
