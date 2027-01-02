// backend/src/controllers/admin.Controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { IssueStatus, UserRole, Prisma } from "@prisma/client";
import otpService from "../services/otp.service";
import emailService from "../services/email.service";
import { hashPassword } from "../config/hash";
import { getDayBounds, ethiopiaDateString } from "../utils/dateBounds";
import { createFieldSlug, normalizeFieldSlug } from "../utils/fieldSlug";

export const getDashboard = async (req: Request, res: Response) => {
  try {
    const role = (req as any).user?.role;
    const todayEthiopia = ethiopiaDateString(new Date());
    const { startOfDay: startOfToday, endOfDay: endOfToday } = getDayBounds(todayEthiopia);
    const now = new Date();
    const todayUtc = new Date(`${todayEthiopia}T00:00:00.000Z`);
    todayUtc.setUTCDate(todayUtc.getUTCDate() - todayUtc.getUTCDay());
    const startOfWeek = getDayBounds(todayUtc.toISOString().slice(0, 10)).startOfDay;

    const userId = (req as any).user?.id;
    if (role !== UserRole.Admin) {
      if (!userId || ![UserRole.Owner, UserRole.Agent].includes(role)) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const fields = await prisma.field.findMany({
        where: role === UserRole.Owner ? { ownerId: userId } : { assignedAgentId: userId },
        select: { id: true },
      });
      const fieldIds = fields.map((field) => field.id);
      const [totalSlotsToday, bookedSlotsToday, missedSlotsToday, totalIssues, inProgressIssues, resolvedIssues, todayIncome, weekIncome, totalIncome] = await Promise.all([
        prisma.slot.count({ where: { fieldId: { in: fieldIds }, startTime: { gte: startOfToday, lt: endOfToday } } }),
        prisma.slot.count({ where: { fieldId: { in: fieldIds }, startTime: { gte: startOfToday, lt: endOfToday }, userId: { not: null } } }),
        prisma.slot.count({ where: { fieldId: { in: fieldIds }, startTime: { gte: startOfToday, lt: endOfToday }, endTime: { lte: now }, userId: null } }),
        prisma.issue.count({ where: role === UserRole.Owner ? { fieldId: { in: fieldIds } } : { agentId: userId } }),
        prisma.issue.count({ where: { ...(role === UserRole.Owner ? { fieldId: { in: fieldIds } } : { agentId: userId }), status: IssueStatus.IN_PROGRESS } }),
        prisma.issue.count({ where: { ...(role === UserRole.Owner ? { fieldId: { in: fieldIds } } : { agentId: userId }), status: IssueStatus.RESOLVED } }),
        role === UserRole.Owner
          ? prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfToday, lt: endOfToday }, booking: { field: { ownerId: userId } } } })
          : Promise.resolve({ _sum: { total: null } }),
        role === UserRole.Owner
          ? prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfWeek, lt: endOfToday }, booking: { field: { ownerId: userId } } } })
          : Promise.resolve({ _sum: { total: null } }),
        role === UserRole.Owner
          ? prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", booking: { field: { ownerId: userId } } } })
          : Promise.resolve({ _sum: { total: null } }),
      ]);

      return res.json({
        role,
        owners: { total: 0, approved: 0, pending: 0, rejected: 0 },
        fields: { totalFields: fields.length, registeredToday: 0, booked: bookedSlotsToday, notBooked: Math.max(0, totalSlotsToday - bookedSlotsToday - missedSlotsToday) },
        bookings: { totalSlotsToday, bookedToday: bookedSlotsToday, unBookedToday: Math.max(0, totalSlotsToday - bookedSlotsToday - missedSlotsToday), missedToday: missedSlotsToday },
        issues: { totalIssues, resolved: resolvedIssues, inProgress: inProgressIssues },
        payments: { todayIncome: todayIncome._sum.total ?? 0, weekIncome: weekIncome._sum.total ?? 0, totalIncome: totalIncome._sum.total ?? 0, profit: 0 },
        agents: { totalAgents: 0, assignedToday: 0, topAgent: null },
      });
    }

    const [
      totalOwners, approvedOwners, pendingOwners, rejectedOwners,
      totalFields, registeredToday,
      totalSlotsToday, bookedSlotsToday, missedSlotsToday,
      totalIssues, inProgressIssues, resolvedIssues, totalAgents,
      paymentsToday, totalIncome, weeklyIncome, profit,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "Owner" } }),
      prisma.user.count({ where: { role: "Owner", approval: "approved" } }),
      prisma.user.count({ where: { role: "Owner", approval: "pending" } }),
      prisma.user.count({ where: { role: "Owner", approval: "rejected" } }),
      prisma.field.count(),
      prisma.field.count({ where: { createdAt: { gte: startOfToday, lt: endOfToday } } }),
      prisma.slot.count({ where: { startTime: { gte: startOfToday, lt: endOfToday } } }),
      prisma.slot.count({ where: { startTime: { gte: startOfToday, lt: endOfToday }, userId: { not: null } } }),
      prisma.slot.count({ where: { startTime: { gte: startOfToday, lt: endOfToday }, endTime: { lte: now }, userId: null } }),
      prisma.issue.count(),
      prisma.issue.count({ where: { status: IssueStatus.IN_PROGRESS } }),
      prisma.issue.count({ where: { status: IssueStatus.RESOLVED } }),
      prisma.user.count({ where: { role: "Agent" } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfToday, lt: endOfToday } } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED" } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfWeek, lt: endOfToday } } }),
      prisma.payment.aggregate({ _sum: { serviceCharge: true }, where: { status: "CONFIRMED", serviceCharge: { gt: 0 }, createdAt: { gte: startOfToday, lt: endOfToday } } }),
    ]);

    const unBookedSlotsToday = totalSlotsToday - bookedSlotsToday - missedSlotsToday;
    return res.json({
      role,
      owners: { total: totalOwners, approved: approvedOwners, pending: pendingOwners, rejected: rejectedOwners },
      fields: { totalFields, registeredToday },
      bookings: { totalSlotsToday, bookedToday: bookedSlotsToday, unBookedToday: unBookedSlotsToday, missedToday: missedSlotsToday },
      issues: { totalIssues, resolved: resolvedIssues, inProgress: inProgressIssues },
      payments: {
        todayIncome: paymentsToday._sum.total || 0,
        totalIncome: totalIncome._sum.total || 0,
        weekIncome: weeklyIncome._sum.total || 0,
        profit: profit._sum.serviceCharge || 0,
      },
      agents: { totalAgents, assignedToday: 0, topAgent: null },
    });
  } catch (error) {
    console.error("Error in getDashboard:", error);
    return res.status(500).json({ message: "Failed to fetch dashboard data" });
  }
};

export const getFieldsWithBookingStatus = async (req: Request, res: Response) => {
  try {
    const role = (req as any).user?.role;
    const ownerId = (req as any).user?.id;
    const selectedDate = (req.query.date as string) || ethiopiaDateString(new Date());
    const { startOfDay, endOfDay } = getDayBounds(selectedDate);
    const now = new Date();

    let ownerFieldId: string | undefined;
    if (role === "Owner") {
      const requestedSlug = String(req.query.fieldSlug || "").trim().toLowerCase();
      if (!requestedSlug) return res.status(400).json({ message: "Field website slug is required." });
      const publicFields = await prisma.field.findMany({
        where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved" } },
        select: { id: true, ownerId: true, field_name: true },
      });
      const slugCounts = new Map<string, number>();
      publicFields.forEach((field) => {
        const base = normalizeFieldSlug(field.field_name);
        slugCounts.set(base, (slugCounts.get(base) ?? 0) + 1);
      });
      const selected = publicFields.find((field) =>
        createFieldSlug(field.field_name, field.id, (slugCounts.get(normalizeFieldSlug(field.field_name)) ?? 0) > 1) === requestedSlug
      );
      if (!selected) return res.status(404).json({ message: "Field website not found." });
      if (selected.ownerId !== ownerId) return res.status(403).json({ message: "You do not own this field website." });
      ownerFieldId = selected.id;
    }
    const fields = await prisma.field.findMany({
      where: role === "Owner" ? { ownerId, ...(ownerFieldId ? { id: ownerFieldId } : {}) } : {},
      include: { owner: { select: { id: true, full_name: true } } },
    });
    const fieldIds = fields.map((field) => field.id);
    const slotCounts = await prisma.slot.groupBy({
      by: ["fieldId"],
      where: { fieldId: { in: fieldIds }, startTime: { gte: startOfDay, lt: endOfDay } },
      _count: { _all: true, userId: true },
    });
    const missedSlotsRaw = await prisma.slot.groupBy({
      by: ["fieldId"],
      where: { fieldId: { in: fieldIds }, startTime: { gte: startOfDay, lt: endOfDay }, endTime: { lte: now }, userId: null },
      _count: { _all: true },
    });

    const results = fields.map((field) => {
      const counts = slotCounts.find((item) => item.fieldId === field.id)?._count as { _all: number; userId: number } | undefined;
      const missedCount = missedSlotsRaw.find((item) => item.fieldId === field.id)?._count as { _all: number } | undefined;
      const totalSlots = counts?._all ?? 0;
      const bookedSlots = counts?.userId ?? 0;
      const missedSlots = missedCount?._all ?? 0;
      return {
        id: field.id,
        field_name: field.field_name,
        field_location: field.field_location,
        owner: { id: field.owner.id, name: field.owner.full_name },
        totalSlots,
        bookedSlots,
        missedSlots,
        unbookedSlots: totalSlots - bookedSlots - missedSlots,
      };
    });
    return res.json(results);
  } catch (error) {
    console.error("Error fetching fields with booking counts:", error);
    return res.status(500).json({ message: "Failed to fetch fields" });
  }
};

export const getSlotsForField = async (req: Request, res: Response) => {
  try {
    const fieldId = String(req.params.fieldId || "");
    const date = String(req.query.date || "");
    if (!fieldId) return res.status(400).json({ message: "Field ID is required" });
    if (!date) return res.status(400).json({ message: "Date is required" });
    const { startOfDay, endOfDay } = getDayBounds(date);
    const slots = await prisma.slot.findMany({
      where: { fieldId, startTime: { gte: startOfDay, lt: endOfDay } },
      orderBy: { startTime: "asc" },
      include: {
        bookings: { select: { id: true, status: true } },
        bookingSlots: { include: { booking: { select: { id: true, status: true } } } },
      },
    });
    const now = new Date();
    return res.json(slots.map((slot) => {
      const relatedBookings = [
        ...slot.bookings,
        ...slot.bookingSlots.map((entry) => entry.booking),
      ];
      const bookingStatus = relatedBookings.some((booking) => booking.status === "in_progress")
        ? "in_progress"
        : relatedBookings[0]?.status ?? null;
      return {
        id: slot.id,
        startTime: slot.startTime,
        endTime: slot.endTime,
        userId: slot.userId,
        bookingStatus,
        isBooked: !!slot.userId,
        isMissed: slot.endTime <= now && !slot.userId,
      };
    }));
  } catch (error) {
    console.error("Error fetching slots:", error);
    return res.status(500).json({ message: "Failed to fetch slots" });
  }
};


export const getAgents = async (_req: Request, res: Response) => {
  try {
    const agents = await prisma.user.findMany({
      where: { role: "Agent" },
      select: { id: true, full_name: true, email: true, phone: true, agentLatitude: true, agentLongitude: true, agentAvailableForInspections: true },
      orderBy: { full_name: "asc" },
    });
    return res.json(agents);
  } catch (error) {
    console.error("Error fetching agents:", error);
    return res.status(500).json({ message: "Failed to fetch agents." });
  }
};


export const createAgent = async (req: Request, res: Response) => {
  const full_name = String(req.body?.full_name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const phone = String(req.body?.phone || "").trim();
  const agentLatitude = req.body?.agentLatitude == null ? null : Number(req.body.agentLatitude);
  const agentLongitude = req.body?.agentLongitude == null ? null : Number(req.body.agentLongitude);
  const additional_phone = req.body?.additional_phone
    ? String(req.body.additional_phone).trim()
    : null;

  if (!full_name || !/^\S+@\S+\.\S+$/.test(email) || !/^\+?[0-9]{9,15}$/.test(phone)) {
    return res.status(400).json({ message: "Provide a name, valid email, and valid phone number." });
  }
  if (additional_phone && !/^\+?[0-9]{9,15}$/.test(additional_phone)) {
    return res.status(400).json({ message: "Additional phone number is invalid." });
  }

  if ((agentLatitude == null) !== (agentLongitude == null) ||
      (agentLatitude != null && (!Number.isFinite(agentLatitude) || agentLatitude < -90 || agentLatitude > 90)) ||
      (agentLongitude != null && (!Number.isFinite(agentLongitude) || agentLongitude < -180 || agentLongitude > 180))) {
    return res.status(400).json({ message: "Provide both valid agent coordinates or leave both blank." });
  }


  try {
    const temporaryPassword = otpService.generateOtp(8);
    const password = await hashPassword(temporaryPassword);
    const agent = await prisma.user.create({
      data: {
        full_name, email, phone, additional_phone, password,
        role: UserRole.Agent, approval: "approved", first_login: true,
        agentLatitude, agentLongitude,
      },
      select: { id: true, full_name: true, email: true, phone: true, role: true, createdAt: true },
    });

    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: email,
        subject: "Your Kuas-Meda Agent Account",
        html: `<h2>Hello ${full_name},</h2><p>Your Kuas-Meda agent account has been created.</p><p>Your temporary password is:</p><h1>${temporaryPassword}</h1><p>Log in and change this password immediately.</p><strong>Kuas-Meda Team</strong>`,
      });
      return res.status(201).json({ message: "Agent created and temporary password emailed.", agent });
    } catch (emailError) {
      console.error("Agent created but credential email failed:", emailError);
      return res.status(202).json({
        message: "Agent account created, but the temporary-password email failed. Arrange secure credential delivery before the agent logs in.",
        agent,
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ message: "An account with this email or phone already exists." });
    }
    console.error("Error creating agent:", error);
    return res.status(500).json({ message: "Failed to create agent." });
  }
};

export const updateAgentAvailability = async (req: Request, res: Response) => {
  const agentId = String(req.params.id || "");
  const available = req.body?.available;
  if (!agentId || typeof available !== "boolean") {
    return res.status(400).json({ message: "Agent ID and an availability value are required." });
  }
  try {
    const result = await prisma.user.updateMany({
      where: { id: agentId, role: UserRole.Agent },
      data: { agentAvailableForInspections: available },
    });
    if (!result.count) return res.status(404).json({ message: "Agent not found." });
    return res.json({ message: available ? "Agent is available for new inspections." : "Agent marked unavailable for new inspections." });
  } catch (error) {
    console.error("Could not update agent availability:", error);
    return res.status(500).json({ message: "Could not update agent availability." });
  }
};

export const updateAgentLocation = async (req: Request, res: Response) => {
  const agentId = String(req.params.id || "");
  const latitude = req.body?.agentLatitude == null ? null : Number(req.body.agentLatitude);
  const longitude = req.body?.agentLongitude == null ? null : Number(req.body.agentLongitude);
  if (!agentId || (latitude == null) !== (longitude == null) ||
      (latitude != null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude != null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))) {
    return res.status(400).json({ message: "Provide both valid coordinates or leave both blank." });
  }
  try {
    const result = await prisma.user.updateMany({
      where: { id: agentId, role: UserRole.Agent },
      data: { agentLatitude: latitude, agentLongitude: longitude },
    });
    if (!result.count) return res.status(404).json({ message: "Agent not found." });
    return res.json({ message: "Agent base location updated." });
  } catch (error) {
    console.error("Could not update agent location:", error);
    return res.status(500).json({ message: "Could not update agent location." });
  }
};


export const resetAgentPassword = async (req: Request, res: Response) => {
  const agentId = String(req.params.id || "");
  if (!agentId) return res.status(400).json({ message: "Agent ID is required." });

  try {
    const agent = await prisma.user.findFirst({
      where: { id: agentId, role: UserRole.Agent },
      select: { id: true, full_name: true, email: true },
    });
    if (!agent) return res.status(404).json({ message: "Agent not found." });

    // Generate a one-time temporary credential; only its bcrypt hash is stored.
    const { randomBytes } = await import("crypto");
    const temporaryPassword = `Km!${randomBytes(12).toString("base64url")}7a`;
    const passwordHash = await hashPassword(temporaryPassword);

    await prisma.user.update({
      where: { id: agent.id },
      data: { password: passwordHash, first_login: true },
    });

    const htmlEscapes: Record<string, string> = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    };
    const safeName = agent.full_name.replace(/[&<>"']/g, (character) => htmlEscapes[character] || character);

    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: agent.email,
        subject: "Your Kuas-Meda Agent Password Has Been Reset",
        html: `<h2>Hello ${safeName},</h2><p>An administrator has reset your Kuas-Meda agent account password.</p><p>Your temporary password is:</p><h2>${temporaryPassword}</h2><p>Please sign in and change this password immediately.</p><p>If you did not expect this change, contact the Kuas-Meda administrator.</p><strong>Kuas-Meda Team</strong>`,
      });
      return res.json({ message: "Agent password reset. The temporary password was emailed to the agent.", delivery: "email" });
    } catch (emailError) {
      console.error("Agent password reset email failed:", emailError);
      return res.status(202).json({
        message: "Password reset, but the email could not be sent. Share this temporary password with the agent privately.",
        delivery: "manual",
        temporaryPassword,
      });
    }
  } catch (error) {
    console.error("Could not reset agent password:", error);
    return res.status(500).json({ message: "Could not reset agent password." });
  }
};
