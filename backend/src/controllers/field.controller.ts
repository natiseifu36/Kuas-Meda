// backend/src/controllers/field.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { numberToHour } from "../config/number_to_hour";
import { generateSlotsForOwner } from "../services/slot.service";
import { FieldOnboardingStatus } from "@prisma/client";
import { createFieldSlug, normalizeFieldSlug } from "../utils/fieldSlug";

export const getFields = async (
  req: Request & { user?: { id: string; role: string } },
  res: Response,
) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    const role = req.user.role.toLowerCase();
    const publicFields = await prisma.field.findMany({
      where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved", first_login: false } },
      select: { id: true, field_name: true },
    });
    const slugCounts = new Map<string, number>();
    publicFields.forEach((field) => {
      const base = normalizeFieldSlug(field.field_name);
      slugCounts.set(base, (slugCounts.get(base) ?? 0) + 1);
    });
    const addSlugs = <T extends { id: string; field_name: string }>(items: T[]) =>
      items.map((field) => ({
        ...field,
        fieldSlug: createFieldSlug(field.field_name, field.id, (slugCounts.get(normalizeFieldSlug(field.field_name)) ?? 0) > 1),
      }));

    if (role === "admin") {
      const fields = await prisma.field.findMany({
        include: {
          owner: { select: { id: true, full_name: true, email: true, phone: true, approval: true } },
          assignedAgent: { select: { id: true, full_name: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      return res.json(addSlugs(fields));
    }
    if (role === "owner") {
      const fields = await prisma.field.findMany({
        where: { ownerId: req.user.id },
        orderBy: { createdAt: "desc" },
      });
      const fieldsWithSlugs = addSlugs(fields);
      const requestedSlug = String(req.query.fieldSlug || "").trim().toLowerCase();
      if (requestedSlug) {
        const selected = fieldsWithSlugs.find((field) => field.fieldSlug === requestedSlug);
        if (!selected) return res.status(404).json({ message: "This field website is not assigned to your account." });
        return res.json([selected]);
      }
      return res.json(fieldsWithSlugs);
    }
    return res.status(403).json({ message: "Forbidden" });
  } catch (error) {
    console.error("Error fetching fields:", error);
    return res.status(500).json({ message: "Failed to fetch fields" });
  }
};

export const createField = async (req: Request, res: Response) => {
  try {
    const {
      ownerId, field_name, field_location, field_latitude, field_longitude,
      opening_hour, closing_hour, break_start_hour, break_end_hour, size, price,
      slotDurationMinutes = 60, minBookingSlots = 1, maxBookingSlots = 4,
      capacity, hasFloodlights = false, hasShower = false, hasLockerRoom = false,
    } = req.body;

    if (!ownerId || !field_name?.trim() || !field_location?.trim() ||
        !Number.isInteger(opening_hour) || opening_hour < 0 || opening_hour > 23 ||
        !Number.isInteger(closing_hour) || closing_hour < 0 || closing_hour > 23 ||
        !Number.isInteger(size) || size < 1 || !Number.isInteger(capacity) || capacity < 1 ||
        typeof hasFloodlights !== "boolean" || typeof hasShower !== "boolean" || typeof hasLockerRoom !== "boolean" || !Number.isInteger(price) || price <= 0 ||
        ![15, 20, 30, 45, 60, 90, 120, 180, 240].includes(slotDurationMinutes) || !Number.isInteger(minBookingSlots) || minBookingSlots < 1 ||
        !Number.isInteger(maxBookingSlots) || maxBookingSlots < minBookingSlots) {
      return res.status(400).json({ message: "Provide an approved owner, field name, location, valid opening/closing hours, field size, and positive hourly price." });
    }
    if ((break_start_hour == null) !== (break_end_hour == null) ||
        (break_start_hour != null && (!Number.isInteger(break_start_hour) || break_start_hour < 0 || break_start_hour > 23)) ||
        (break_end_hour != null && (!Number.isInteger(break_end_hour) || break_end_hour < 0 || break_end_hour > 23))) {
      return res.status(400).json({ message: "Provide both valid break hours or leave both empty." });
    }
    if (opening_hour >= closing_hour) {
      return res.status(400).json({ message: "Closing time must be later than opening time." });
    }
    if (break_start_hour != null &&
        (break_start_hour < opening_hour || break_end_hour > closing_hour || break_start_hour >= break_end_hour)) {
      return res.status(400).json({ message: "The break must be inside working hours and end after it starts." });
    }
    if ((field_latitude == null) !== (field_longitude == null) ||
        (field_latitude != null && (!Number.isFinite(Number(field_latitude)) || Number(field_latitude) < -90 || Number(field_latitude) > 90)) ||
        (field_longitude != null && (!Number.isFinite(Number(field_longitude)) || Number(field_longitude) < -180 || Number(field_longitude) > 180))) {
      return res.status(400).json({ message: "Provide both valid field coordinates or leave both blank." });
    }

    const owner = await prisma.user.findFirst({
      where: { id: ownerId, role: "Owner", approval: "approved" },
      select: { id: true },
    });
    if (!owner) return res.status(400).json({ message: "Selected owner is not approved." });

    const field = await prisma.field.create({
      data: {
        ownerId, field_name: field_name.trim(), field_location: field_location.trim(),
        field_latitude, field_longitude,
        opening_time: numberToHour(opening_hour),
        closing_time: numberToHour(closing_hour),
        break_start: break_start_hour == null ? null : numberToHour(break_start_hour),
        break_end: break_end_hour == null ? null : numberToHour(break_end_hour),
        size, capacity, hasFloodlights, hasShower, hasLockerRoom, price, slotDurationMinutes, minBookingSlots, maxBookingSlots,
      },
    });
    return res.status(201).json({ message: "Field created", field });
  } catch (error) {
    console.error("Error creating field:", error);
    return res.status(500).json({ message: "Failed to create field" });
  }
};

export const updateField = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id || "");
    const {
      field_name, field_location, field_latitude, field_longitude,
      opening_hour, closing_hour, break_start_hour, break_end_hour, size, price,
      slotDurationMinutes, minBookingSlots, maxBookingSlots, capacity, hasFloodlights, hasShower, hasLockerRoom,
    } = req.body;
    if (opening_hour !== undefined && (!Number.isInteger(opening_hour) || opening_hour < 0 || opening_hour > 23)) {
      return res.status(400).json({ message: "Opening hour must be between 0 and 23." });
    }
    if (closing_hour !== undefined && (!Number.isInteger(closing_hour) || closing_hour < 0 || closing_hour > 23)) {
      return res.status(400).json({ message: "Closing hour must be between 0 and 23." });
    }
    if (slotDurationMinutes !== undefined && ![15, 20, 30, 45, 60, 90, 120, 180, 240].includes(slotDurationMinutes)) {
      return res.status(400).json({ message: "Slot duration must be 15, 20, 30, 45, 60, 90, 120, 180, or 240 minutes." });
    }
    if (minBookingSlots !== undefined && (!Number.isInteger(minBookingSlots) || minBookingSlots < 1)) return res.status(400).json({ message: "Minimum booking slots must be at least 1." });
    if (maxBookingSlots !== undefined && (!Number.isInteger(maxBookingSlots) || maxBookingSlots < 1)) return res.status(400).json({ message: "Maximum booking slots must be at least 1." });
    const existingField = await prisma.field.findUnique({ where: { id }, select: {
      minBookingSlots: true, maxBookingSlots: true, ownerId: true, assignedAgentId: true,
      field_name: true, field_location: true, field_latitude: true, field_longitude: true,
      size: true, capacity: true, hasFloodlights: true, hasShower: true, hasLockerRoom: true, opening_time: true, closing_time: true,
      break_start: true, break_end: true,
    } });
    if (!existingField) return res.status(404).json({ message: "Field not found." });
    if (field_name !== undefined && !String(field_name).trim()) return res.status(400).json({ message: "Field name cannot be empty." });
    if (field_location !== undefined && !String(field_location).trim()) return res.status(400).json({ message: "Field location cannot be empty." });
    if (size !== undefined && (!Number.isInteger(size) || size < 1)) return res.status(400).json({ message: "Field size must be a positive whole number." });
    if (price !== undefined && (!Number.isInteger(price) || price <= 0)) return res.status(400).json({ message: "Hourly price must be a positive whole number." });
    const finalOpeningHour = opening_hour ?? existingField.opening_time?.getUTCHours();
    const finalClosingHour = closing_hour ?? existingField.closing_time?.getUTCHours();
    if (finalOpeningHour == null || finalClosingHour == null || finalOpeningHour >= finalClosingHour) {
      return res.status(400).json({ message: "Closing time must be later than opening time." });
    }
    const finalBreakStart = break_start_hour === undefined ? existingField.break_start?.getUTCHours() ?? null : break_start_hour;
    const finalBreakEnd = break_end_hour === undefined ? existingField.break_end?.getUTCHours() ?? null : break_end_hour;
    if ((finalBreakStart == null) !== (finalBreakEnd == null) ||
        (finalBreakStart != null && finalBreakEnd != null && (!Number.isInteger(finalBreakStart) || finalBreakStart < finalOpeningHour || finalBreakStart >= finalBreakEnd || finalBreakEnd > finalClosingHour))) {
      return res.status(400).json({ message: "The break must include both times, be inside working hours, and end after it starts." });
    }
    const finalLatitude = field_latitude === undefined ? existingField.field_latitude : field_latitude;
    const finalLongitude = field_longitude === undefined ? existingField.field_longitude : field_longitude;
    if ((finalLatitude == null) !== (finalLongitude == null) ||
        (finalLatitude != null && (!Number.isFinite(Number(finalLatitude)) || Number(finalLatitude) < -90 || Number(finalLatitude) > 90)) ||
        (finalLongitude != null && (!Number.isFinite(Number(finalLongitude)) || Number(finalLongitude) < -180 || Number(finalLongitude) > 180))) {
      return res.status(400).json({ message: "Provide both valid field coordinates or leave both blank." });
    }
    if (capacity !== undefined && (!Number.isInteger(capacity) || capacity < 1)) return res.status(400).json({ message: "Capacity must be a positive whole number." });
    if (hasFloodlights !== undefined && typeof hasFloodlights !== "boolean") return res.status(400).json({ message: "Floodlight status must be true or false." });
    if (hasShower !== undefined && typeof hasShower !== "boolean") return res.status(400).json({ message: "Shower availability must be true or false." });
    if (hasLockerRoom !== undefined && typeof hasLockerRoom !== "boolean") return res.status(400).json({ message: "Locker room availability must be true or false." });
    const finalMin = minBookingSlots ?? existingField.minBookingSlots;
    const finalMax = maxBookingSlots ?? existingField.maxBookingSlots;
    if (!Number.isInteger(finalMin) || finalMin < 1 || !Number.isInteger(finalMax) || finalMax < finalMin) return res.status(400).json({ message: "Maximum booking slots must be greater than or equal to the minimum." });
    const hourChanged = (value: number | undefined, existing: Date | null) =>
      value !== undefined && (existing?.getUTCHours() ?? null) !== value;
    const optionalHourChanged = (value: number | null | undefined, existing: Date | null) =>
      value !== undefined && (value == null ? null : value) !== (existing?.getUTCHours() ?? null);
    const inspectionRelevantChange =
      (field_name !== undefined && field_name.trim() !== existingField.field_name) ||
      (field_location !== undefined && field_location.trim() !== existingField.field_location) ||
      (field_latitude !== undefined && field_latitude !== existingField.field_latitude) ||
      (field_longitude !== undefined && field_longitude !== existingField.field_longitude) ||
      (size !== undefined && size !== existingField.size) ||
      (capacity !== undefined && capacity !== existingField.capacity) ||
      (hasFloodlights !== undefined && hasFloodlights !== existingField.hasFloodlights) ||
      (hasShower !== undefined && hasShower !== existingField.hasShower) ||
      (hasLockerRoom !== undefined && hasLockerRoom !== existingField.hasLockerRoom) ||
      hourChanged(opening_hour, existingField.opening_time) ||
      hourChanged(closing_hour, existingField.closing_time) ||
      optionalHourChanged(break_start_hour, existingField.break_start) ||
      optionalHourChanged(break_end_hour, existingField.break_end);

    const updatedField = await prisma.field.update({
      where: { id },
      data: {
        field_name: field_name?.trim(),
        field_location: field_location?.trim(),
        field_latitude, field_longitude,
        opening_time: opening_hour === undefined ? undefined : numberToHour(opening_hour),
        closing_time: closing_hour === undefined ? undefined : numberToHour(closing_hour),
        break_start: break_start_hour === undefined ? undefined : break_start_hour == null ? null : numberToHour(break_start_hour),
        break_end: break_end_hour === undefined ? undefined : break_end_hour == null ? null : numberToHour(break_end_hour),
        size, capacity, hasFloodlights, hasShower, hasLockerRoom, price, slotDurationMinutes, minBookingSlots, maxBookingSlots,
        onboardingStatus: inspectionRelevantChange
          ? existingField.assignedAgentId
            ? FieldOnboardingStatus.INSPECTION_IN_PROGRESS
            : FieldOnboardingStatus.PENDING_INSPECTION
          : undefined,
      },
    });
    if (inspectionRelevantChange) {
      await prisma.user.update({
        where: { id: existingField.ownerId },
        data: { inspectionVerifiedAt: null },
      });
    }
    const scheduleChanged = opening_hour !== undefined || closing_hour !== undefined || break_start_hour !== undefined || break_end_hour !== undefined || slotDurationMinutes !== undefined;
    if (scheduleChanged) {
      await prisma.bookingOtp.deleteMany({ where: { fieldId: id } });
      await prisma.slot.deleteMany({
        where: {
          fieldId: id, startTime: { gte: new Date() }, userId: null,
          bookings: { none: {} }, bookingSlots: { none: {} }, slotLocks: { none: {} },
        },
      });
      await generateSlotsForOwner(updatedField.ownerId);
    }
    return res.json({ message: "Field updated", field: updatedField });
  } catch (error) {
    console.error("Error updating field:", error);
    return res.status(500).json({ message: "Failed to update field" });
  }
};

export const deleteField = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id || "");
    await prisma.field.delete({ where: { id } });
    return res.json({ message: "Field deleted" });
  } catch (error) {
    console.error("Error deleting field:", error);
    return res.status(500).json({ message: "Failed to delete field" });
  }
};
