// backend/src/controllers/admin.Controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { IssueStatus } from "@prisma/client";
import dayjs from "dayjs";

export const getDashboard = async (req: Request, res: Response) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const now = new Date();

    const [
      // Owner information
      totalOwners,
      approvedOwners,
      pendingOwners,
      rejectedOwners,

      //field and slotinformation
      totalFields,
      totalSlotsToday,
      bookedSlotsToday,
      missedSlotsToday,

      // issue information
      totalIssues,
      inProgressIssues,
      resolvedIssues,

      // agents information
      totalAgents,
      paymentsToday,
      totalIncome,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "Owner" } }),

      prisma.user.count({
        where: { role: "Owner", approval: "approved" },
      }),

      prisma.user.count({
        where: { role: "Owner", approval: "pending" },
      }),

      prisma.user.count({
        where: { role: "Owner", approval: "rejected" },
      }),

      prisma.field.count(),

      prisma.slot.count({
        where: {
          startTime: {
            gte: startOfToday,
            lt: endOfToday,
          },
        },
      }),

      prisma.slot.count({
        where: {
          startTime: {
            gte: startOfToday,
            lt: endOfToday,
          },
          userId: { not: null },
        },
      }),

      prisma.slot.count({
        where: {
          startTime: {
            gte: startOfToday,
            lt: endOfToday,
            lte: now,
          },
          userId: null,
        },
      }),

      prisma.issue.count(),

      prisma.issue.count({
        where: { status: IssueStatus.IN_PROGRESS },
      }),

      prisma.issue.count({
        where: { status: IssueStatus.RESOLVED },
      }),

      prisma.user.count({ where: { role: "Agent" } }),

      prisma.booking.aggregate({
        _sum: { totalPrice: true },
        where: { createdAt: { gte: startOfToday } },
      }),

      prisma.booking.aggregate({
        _sum: { totalPrice: true },
      }),
    ]);

    const unBookedSlotsToday =
      totalSlotsToday - bookedSlotsToday - missedSlotsToday;

    res.json({
      role: "Admin",
      owners: {
        total: totalOwners,
        approved: approvedOwners,
        pending: pendingOwners,
        rejected: rejectedOwners,
      },
      fields: {
        totalFields,
        booked: bookedSlotsToday,
        notBooked: unBookedSlotsToday,
        bookingsToday: bookedSlotsToday,
      },
      bookings: {
        totalSlotsToday,
        bookedToday: bookedSlotsToday,
        unBookedToday: unBookedSlotsToday,
        missedToday: missedSlotsToday,
      },
      issues: {
        totalIssues,
        resolved: resolvedIssues,
        inProgress: inProgressIssues,
      },
      payments: {
        todayIncome: paymentsToday._sum.totalPrice || 0,
        totalIncome: totalIncome._sum.totalPrice || 0,
        revenue: totalIncome._sum.totalPrice || 0,
      },
      agents: {
        totalAgents,
        assignedToday: 0,
        topAgent: resolvedIssues,
      },
    });
  } catch (error) {
    console.error("Error in getDashboard:", error);
    res.status(500).json({ message: "Failed to fetch dashboard data" });
  }
};

export const getFieldsWithBookingStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const role = (req as any).user?.role;
    const ownerId = (req as any).user?.id;
    const dateStr = req.query.date as string;

    // Use dayjs for consistent date handling
    const selectedDate = dateStr ? dayjs(dateStr) : dayjs();
    const startOfDay = selectedDate.startOf("day").toDate();
    const endOfDay = selectedDate.endOf("day").toDate();

    // Fetch fields based on role
    let fields;
    if (role === "Admin") {
      fields = await prisma.field.findMany({ include: { owner: true } });
    } else if (role === "Owner") {
      fields = await prisma.field.findMany({
        where: { ownerId },
        include: { owner: true },
      });
    } else {
      return res.status(403).json({ message: "Invalid role" });
    }

    const now = new Date();

    const results = await Promise.all(
      fields.map(async (field) => {
        // Fetch slots for this field
        const slots = await prisma.slot.findMany({
          where: {
            fieldId: field.id,
            startTime: {
              gte: startOfDay,
              lt: endOfDay,
            },
          },
          orderBy: { startTime: "asc" },
        });

        // Compute slot statuses
        const slotsWithStatus = slots.map((slot) => ({
          id: slot.id,
          startTime: slot.startTime,
          isBooked: slot.userId !== null,
          isMissed: slot.userId === null && slot.startTime < now,
        }));

        const totalSlots = slots.length;
        const bookedSlots = slotsWithStatus.filter((s) => s.isBooked).length;
        const missedSlots = slotsWithStatus.filter((s) => s.isMissed).length;
        const unbookedSlots = totalSlots - bookedSlots - missedSlots;

        return {
          id: field.id,
          field_name: field.field_name,
          field_location: field.field_location,
          owner: { name: field.owner?.full_name, id: field.owner.id },
          totalSlots,
          bookedSlots,
          unbookedSlots,
          missedSlots,
          slots: slotsWithStatus, // full slot details
        };
      }),
    );

    res.json(results);
  } catch (error) {
    console.error("Error fetching fields with booking status:", error);
    res.status(500).json({ message: "Failed to fetch fields" });
  }
};

