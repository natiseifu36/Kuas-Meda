import { Request, Response } from "express";
import { EmployeeRole, Prisma, UserRole } from "@prisma/client";
import { randomBytes } from "crypto";
import prisma from "../config/prisma";
import { hashPassword } from "../config/hash";
import emailService from "../services/email.service";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";

const ACTIVE_EMPLOYEE_LIMIT = 2;
const CHECK_IN_EARLY_WINDOW_MS = 60 * 60 * 1000;

function ownerIdFrom(req: Request): string | null {
  return (req as AuthenticatedRequest).user?.id ?? null;
}

export const getOwnerEmployeeFields = async (req: Request, res: Response) => {
  const ownerId = ownerIdFrom(req);
  if (!ownerId) return res.status(401).json({ message: "Unauthorized." });
  try {
    const fields = await prisma.field.findMany({
      where: { ownerId, onboardingStatus: "APPROVED" },
      select: { id: true, field_name: true, field_location: true },
      orderBy: { field_name: "asc" },
    });
    return res.json(fields);
  } catch (error) {
    console.error("Unable to load employee fields:", error);
    return res.status(500).json({ message: "Unable to load your approved fields." });
  }
};

export const getOwnerEmployees = async (req: Request, res: Response) => {
  const ownerId = ownerIdFrom(req);
  if (!ownerId) return res.status(401).json({ message: "Unauthorized." });
  const fieldId = typeof req.query.fieldId === "string" ? req.query.fieldId : undefined;
  try {
    if (fieldId) {
      const field = await prisma.field.findFirst({ where: { id: fieldId, ownerId }, select: { id: true } });
      if (!field) return res.status(403).json({ message: "That field does not belong to your account." });
    }
    const employees = await prisma.user.findMany({
      where: {
        role: UserRole.Employee,
        employeeOwnerId: ownerId,
        ...(fieldId ? { employeeFieldAssignments: { some: { fieldId } } } : {}),
      },
      select: {
        id: true, full_name: true, email: true, phone: true, employeeRole: true,
        isActive: true, createdAt: true,
        employeeFieldAssignments: { include: { field: { select: { id: true, field_name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json(employees.map((employee) => ({
      ...employee,
      fields: employee.employeeFieldAssignments.map((assignment) => assignment.field),
      employeeFieldAssignments: undefined,
    })));
  } catch (error) {
    console.error("Unable to load owner employees:", error);
    return res.status(500).json({ message: "Unable to load employees." });
  }
};

export const createOwnerEmployee = async (req: Request, res: Response) => {
  const ownerId = ownerIdFrom(req);
  if (!ownerId) return res.status(401).json({ message: "Unauthorized." });

  const full_name = String(req.body?.full_name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const phone = String(req.body?.phone ?? "").replace(/[\s-]/g, "");
  const employeeRole = req.body?.employeeRole as EmployeeRole;
  const rawFieldIds: unknown = req.body?.fieldIds;
  const fieldIds: string[] = Array.isArray(rawFieldIds)
    ? [...new Set<string>(
        rawFieldIds
          .map((value: unknown) => String(value).trim())
          .filter((value: string) => value.length > 0),
      )]
    : [];

  if (!full_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^(\+251|0)9\d{8}$/.test(phone) ||
      !Object.values(EmployeeRole).includes(employeeRole) || fieldIds.length === 0) {
    return res.status(400).json({ message: "Provide a full name, valid email, Ethiopian mobile number, employee role, and at least one field." });
  }

  try {
    const temporaryPassword = "Km!" + randomBytes(12).toString("base64url") + "7a";
    const password = await hashPassword(temporaryPassword);

    // Serialize employee creation/reactivation per owner so simultaneous requests
    // cannot exceed the two-active-employee limit.
    const employee = await prisma.$transaction(async (tx) => {
      const ownerLock = await tx.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "User" WHERE "id" = ${ownerId} FOR UPDATE`;
      if (!ownerLock.length) {
        throw Object.assign(new Error("Only an active, approved owner can create employees."), { statusCode: 403 });
      }

      const owner = await tx.user.findFirst({
        where: { id: ownerId, role: UserRole.Owner, approval: "approved", isActive: true },
        select: { id: true },
      });
      if (!owner) {
        throw Object.assign(new Error("Only an active, approved owner can create employees."), { statusCode: 403 });
      }

      const activeCount = await tx.user.count({
        where: { role: UserRole.Employee, employeeOwnerId: ownerId, isActive: true },
      });
      if (activeCount >= ACTIVE_EMPLOYEE_LIMIT) {
        throw Object.assign(new Error("Your account can have up to two active employees. Deactivate an employee before adding another."), { statusCode: 409 });
      }

      const fields = await tx.field.findMany({
        where: { id: { in: fieldIds }, ownerId, onboardingStatus: "APPROVED" },
        select: { id: true },
      });
      if (fields.length !== fieldIds.length) {
        throw Object.assign(new Error("One or more selected fields are not approved fields owned by your account."), { statusCode: 400 });
      }

      return tx.user.create({
        data: {
          full_name, email, phone, password,
          role: UserRole.Employee,
          approval: "approved",
          first_login: true,
          isActive: true,
          employeeRole,
          employeeOwner: { connect: { id: ownerId } },
          employeeFieldAssignments: {
            create: fieldIds.map((fieldId) => ({ field: { connect: { id: fieldId } } })),
          },
        },
        select: { id: true, full_name: true, email: true, phone: true, employeeRole: true, isActive: true },
      });
    });

    const safeName = full_name.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character] || character);

    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: email,
        subject: "Your Kuas-Meda Field Employee Account",
        html: "<h2>Hello " + safeName + ",</h2><p>Your field owner has created a Kuas-Meda employee account for you.</p><p><b>Login email:</b> " + email + "</p><p><b>Temporary password:</b></p><h2>" + temporaryPassword + "</h2><p>Sign in at Kuas-Meda and change this password before using the employee check-in scanner.</p><p>Kuas-Meda Team</p>",
      });
      return res.status(201).json({ message: "Employee account created and temporary password emailed.", employee });
    } catch (emailError) {
      console.error("Employee credential email failed:", emailError);
      return res.status(202).json({
        message: "Employee account created, but the credential email failed. Share this temporary password privately.",
        employee,
        temporaryPassword,
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ message: "An account with this email or phone already exists." });
    }
    const statusCode = typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode: unknown }).statusCode)
      : 500;
    const errorMessage = error instanceof Error ? error.message : "Unable to create employee account.";
    if (statusCode === 500) console.error("Unable to create employee:", error);
    return res.status(statusCode || 500).json({ message: errorMessage });
  }
};

export const setOwnerEmployeeActive = async (req: Request, res: Response) => {
  const ownerId = ownerIdFrom(req);
  const employeeId = String(req.params.employeeId || "");
  const active = req.body?.active;
  if (!ownerId) return res.status(401).json({ message: "Unauthorized." });
  if (!employeeId || typeof active !== "boolean") {
    return res.status(400).json({ message: "Employee ID and active state are required." });
  }
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const ownerLock = await tx.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "User" WHERE "id" = ${ownerId} FOR UPDATE`;
      if (!ownerLock.length) {
        throw Object.assign(new Error("Owner account not found."), { statusCode: 404 });
      }
      const employee = await tx.user.findFirst({
        where: { id: employeeId, role: UserRole.Employee, employeeOwnerId: ownerId },
        select: { id: true, isActive: true },
      });
      if (!employee) {
        throw Object.assign(new Error("Employee not found for your account."), { statusCode: 404 });
      }
      if (active && !employee.isActive) {
        const activeCount = await tx.user.count({
          where: { role: UserRole.Employee, employeeOwnerId: ownerId, isActive: true },
        });
        if (activeCount >= ACTIVE_EMPLOYEE_LIMIT) {
          throw Object.assign(new Error("Your account can have up to two active employees."), { statusCode: 409 });
        }
      }
      return tx.user.update({ where: { id: employeeId }, data: { isActive: active } });
    });
    return res.json({ message: active ? "Employee reactivated." : "Employee deactivated." });
  } catch (error) {
    const statusCode = typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode: unknown }).statusCode)
      : 500;
    const errorMessage = error instanceof Error ? error.message : "Unable to update employee account.";
    if (statusCode === 500) console.error("Unable to update employee state:", error);
    return res.status(statusCode || 500).json({ message: errorMessage });
  }
};

export const getEmployeeAssignedFields = async (req: Request, res: Response) => {
  const employeeId = (req as AuthenticatedRequest).user?.id;
  if (!employeeId) return res.status(401).json({ message: "Unauthorized." });
  try {
    const employee = await prisma.user.findFirst({
      where: { id: employeeId, role: UserRole.Employee, isActive: true, approval: "approved" },
      include: {
        employeeFieldAssignments: {
          include: { field: { select: { id: true, field_name: true, field_location: true } } },
        },
      },
    });
    if (!employee) return res.status(403).json({ message: "Your employee account is inactive." });
    return res.json(employee.employeeFieldAssignments.map((assignment) => assignment.field));
  } catch (error) {
    console.error("Unable to load employee fields:", error);
    return res.status(500).json({ message: "Unable to load assigned fields." });
  }
};

export const checkInBookingByQr = async (req: Request, res: Response) => {
  const employeeId = (req as AuthenticatedRequest).user?.id;
  if (!employeeId) return res.status(401).json({ message: "Unauthorized." });

  const payload = String(req.body?.payload ?? "").trim();
  const qrMatch = payload.match(/^KUAS-MEDA\|BOOKING\|([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i);
  if (!qrMatch) {
    return res.status(400).json({ message: "This is not a valid Kuas-Meda customer booking QR code." });
  }
  const bookingId = qrMatch[1];

  try {
    const result = await prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRawUnsafe<Array<{ id: string }>>(
        'SELECT "id" FROM "Booking" WHERE "id" = $1 FOR UPDATE',
        bookingId,
      );
      if (!lockedRows.length) throw Object.assign(new Error("Booking not found."), { statusCode: 404 });

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          field: { include: { owner: { select: { id: true, role: true, approval: true, isActive: true } } } },
          slot: true,
          slots: { include: { slot: true } },
        },
      });
      if (!booking) throw Object.assign(new Error("Booking not found."), { statusCode: 404 });

      const employee = await tx.user.findFirst({
        where: {
          id: employeeId,
          role: UserRole.Employee,
          approval: "approved",
          isActive: true,
          employeeOwnerId: booking.field.ownerId,
          employeeOwner: { is: { role: UserRole.Owner, approval: "approved", isActive: true } },
          employeeFieldAssignments: { some: { fieldId: booking.fieldId } },
        },
        select: { id: true },
      });
      if (!employee) {
        throw Object.assign(new Error("You are not an active employee assigned to this field."), { statusCode: 403 });
      }

      if (booking.status === "in_progress") {
        throw Object.assign(new Error("This booking has already been checked in."), { statusCode: 409 });
      }
      if (booking.status !== "confirmed") {
        throw Object.assign(new Error("Only confirmed bookings can be checked in."), { statusCode: 409 });
      }

      const payment = await tx.payment.findFirst({
        where: { bookingId, status: "CONFIRMED" },
        select: { id: true },
      });
      if (!payment) {
        throw Object.assign(new Error("This booking does not have a confirmed payment."), { statusCode: 409 });
      }

      const slots = booking.slots.length
        ? booking.slots.map((entry) => entry.slot)
        : [booking.slot];
      const firstStart = Math.min(...slots.map((slot) => slot.startTime.getTime()));
      const lastEnd = Math.max(...slots.map((slot) => slot.endTime.getTime()));
      const now = Date.now();
      if (now < firstStart - CHECK_IN_EARLY_WINDOW_MS) {
        throw Object.assign(new Error("Check-in opens 60 minutes before the booking starts."), { statusCode: 409 });
      }
      if (now > lastEnd) {
        throw Object.assign(new Error("This booking's check-in window has ended."), { statusCode: 409 });
      }

      const checkIn = await tx.bookingCheckIn.create({
        data: { bookingId, fieldId: booking.fieldId, employeeId },
      });
      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: { status: "in_progress" },
        select: { id: true, status: true, customerFullName: true, customerPhone: true, date: true },
      });
      return {
        booking: updatedBooking,
        field: { id: booking.field.id, name: booking.field.field_name, location: booking.field.field_location },
        slots: slots.map((slot) => ({ startTime: slot.startTime, endTime: slot.endTime })),
        checkedInAt: checkIn.scannedAt,
      };
    });

    return res.json({
      message: "Customer checked in. Booking status is now In Progress.",
      ...result,
    });
  } catch (error) {
    const statusCode = typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode: unknown }).statusCode)
      : 500;
    const message = error instanceof Error ? error.message : "Could not check in this booking.";
    if (statusCode === 500) console.error("QR booking check-in failed:", error);
    return res.status(statusCode || 500).json({ message });
  }
};
