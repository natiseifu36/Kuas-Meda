// backend/src/controllers/agent.Controller.ts
import { Response } from "express";
import prisma from "../config/prisma";
import { UserRole, IssueStatus, FieldInspectionStatus, FieldOnboardingStatus } from "@prisma/client";
const { compareFieldInspection } = require("../services/field-inspection.rules.cjs");

interface AuthRequest {
  user?: { id: string; role: UserRole };
  params: { id?: string | string[] };
  body?: any;
}

// Get Agent Dashboard
export const getAgentDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const agentId = req.user?.id;
    if (!agentId) return res.status(401).json({ message: "Unauthorized" });

    const totalIssues = await prisma.issue.count({ where: { agentId } });
    const resolvedIssues = await prisma.issue.count({
      where: { agentId, status: IssueStatus.RESOLVED },
    });

    const inProgressIssues = totalIssues - resolvedIssues;

    res.json({
      agentId,
      issues: {
        total: totalIssues,
        resolved: resolvedIssues,
        inProgress: inProgressIssues,
      },
    });
  } catch (error) {
    console.error("Error in getAgentDashboard:", error);
    res.status(500).json({ message: "Failed to fetch agent dashboard" });
  }
};

// Assign issue to agent
export const assignIssueToAgent = async (req: AuthRequest, res: Response) => {
  try {
    const agentId = req.user?.id;
    if (!agentId) return res.status(401).json({ message: "Unauthorized" });

    const issueId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    if (!issueId)
      return res.status(400).json({ message: "Issue ID is required" });

    const issue = await prisma.issue.update({
      where: { id: issueId },
      data: { agentId },
    });
    res.json({ message: "Issue assigned to agent", issue });
  } catch (error) {
    console.error("Error assigning issue:", error);
    res.status(500).json({ message: "Failed to assign issue" });
  }
};

// Mark issue as resolved
export const resolveIssue = async (req: AuthRequest, res: Response) => {
  try {
    const agentId = req.user?.id;
    if (!agentId) return res.status(401).json({ message: "Unauthorized" });

    const issueId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    if (!issueId)
      return res.status(400).json({ message: "Issue ID is required" });

    const issue = await prisma.issue.updateMany({
      where: { id: issueId, agentId },
      data: { status: IssueStatus.RESOLVED }, // ✅ Use enum here
    });

    if (issue.count === 0)
      return res
        .status(404)
        .json({ message: "Issue not found or not assigned to you" });

    res.json({ message: "Issue marked as resolved" });
  } catch (error) {
    console.error("Error resolving issue:", error);
    res.status(500).json({ message: "Failed to resolve issue" });
  }
};

// List field inspections assigned to the authenticated agent.
export const getAssignedFieldInspections = async (req: AuthRequest, res: Response) => {
  try {
    const agentId = req.user?.id;
    if (!agentId) return res.status(401).json({ message: "Unauthorized" });
    const fields = await prisma.field.findMany({
      where: { assignedAgentId: agentId, onboardingStatus: { in: [
        FieldOnboardingStatus.INSPECTION_IN_PROGRESS,
        FieldOnboardingStatus.CHANGES_REQUIRED,
        FieldOnboardingStatus.INSPECTED,
      ] } },
      include: {
        owner: { select: { id: true, full_name: true, email: true, phone: true, paperAgreementSignedAt: true, trainingCompletedAt: true, trainedEmployeeCount: true } },
        inspections: { orderBy: { inspectedAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "asc" },
    });
    return res.json(fields);
  } catch (error) {
    console.error("Error fetching assigned field inspections:", error);
    return res.status(500).json({ message: "Failed to fetch assigned inspections." });
  }
};

// Submit an auditable, field-specific physical inspection.
export const submitFieldInspection = async (req: AuthRequest, res: Response) => {
  try {
    const agentId = req.user?.id;
    const fieldId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!agentId) return res.status(401).json({ message: "Unauthorized" });
    if (!fieldId) return res.status(400).json({ message: "Field ID is required." });

    const {
      status, verifiedHasFloodlights, verifiedHasShower, verifiedHasLockerRoom,
      verifiedCapacity, verifiedSize, verifiedOpeningHour, verifiedClosingHour, discrepancyNotes, evidence,
    } = req.body || {};

    if (![FieldInspectionStatus.PASSED, FieldInspectionStatus.CHANGES_REQUIRED, FieldInspectionStatus.FAILED].includes(status)) {
      return res.status(400).json({ message: "Select a valid inspection result." });
    }
    if (typeof verifiedHasFloodlights !== "boolean" || typeof verifiedHasShower !== "boolean" ||
        typeof verifiedHasLockerRoom !== "boolean" || !Number.isInteger(verifiedCapacity) || verifiedCapacity < 1 ||
        !Number.isInteger(verifiedSize) || verifiedSize < 1 ||
        !Number.isInteger(verifiedOpeningHour) || verifiedOpeningHour < 0 || verifiedOpeningHour > 23 ||
        !Number.isInteger(verifiedClosingHour) || verifiedClosingHour < 0 || verifiedClosingHour > 23 ||
        verifiedClosingHour <= verifiedOpeningHour) {
      return res.status(400).json({ message: "Provide valid verified floodlight, capacity, field size, and working-hour details." });
    }

    const field = await prisma.field.findFirst({
      where: { id: fieldId, assignedAgentId: agentId },
      select: {
        id: true, ownerId: true, onboardingStatus: true, hasFloodlights: true, hasShower: true, hasLockerRoom: true, capacity: true, size: true,
        opening_time: true, closing_time: true,
      },
    });
    if (!field) return res.status(404).json({ message: "Field not found or not assigned to you." });
    if (field.onboardingStatus !== FieldOnboardingStatus.INSPECTION_IN_PROGRESS &&
        field.onboardingStatus !== FieldOnboardingStatus.CHANGES_REQUIRED) {
      return res.status(409).json({ message: "This field is not currently awaiting an inspection." });
    }

    const mismatches: string[] = compareFieldInspection(
      {
        hasFloodlights: field.hasFloodlights,
        hasShower: field.hasShower,
        hasLockerRoom: field.hasLockerRoom,
        capacity: field.capacity,
        size: field.size,
        openingHour: field.opening_time.getUTCHours(),
        closingHour: field.closing_time.getUTCHours(),
      },
      {
        hasFloodlights: verifiedHasFloodlights,
        hasShower: verifiedHasShower,
        hasLockerRoom: verifiedHasLockerRoom,
        capacity: verifiedCapacity,
        size: verifiedSize,
        openingHour: verifiedOpeningHour,
        closingHour: verifiedClosingHour,
      },
    );

    if (status === FieldInspectionStatus.PASSED && mismatches.length) {
      return res.status(409).json({
        message: "This field cannot pass inspection because verified details do not match the registration.",
        mismatches,
      });
    }
    if ((mismatches.length || status !== FieldInspectionStatus.PASSED) && !String(discrepancyNotes || "").trim()) {
      return res.status(400).json({ message: "Explain the differences found during inspection." });
    }

    const inspection = await prisma.$transaction(async (tx) => {
      const created = await tx.fieldInspection.create({
        data: {
          fieldId, agentId, status, verifiedHasFloodlights, verifiedHasShower, verifiedHasLockerRoom,
          verifiedCapacity, verifiedSize, verifiedOpeningHour, verifiedClosingHour,
          discrepancyNotes: String(discrepancyNotes || "").trim() || null,
          evidence: evidence ?? undefined,
        },
      });
      await tx.field.update({
        where: { id: fieldId },
        data: {
          onboardingStatus: status === FieldInspectionStatus.PASSED
            ? FieldOnboardingStatus.INSPECTED
            : FieldOnboardingStatus.CHANGES_REQUIRED,
        },
      });
      const fieldsAwaitingInspection = await tx.field.count({
        where: { ownerId: field.ownerId, onboardingStatus: { not: FieldOnboardingStatus.INSPECTED } },
      });
      await tx.user.update({
        where: { id: field.ownerId },
        data: { inspectionVerifiedAt: fieldsAwaitingInspection === 0 ? new Date() : null },
      });
      return created;
    });
    return res.status(201).json({ message: "Field inspection submitted.", inspection, mismatches });
  } catch (error) {
    console.error("Error submitting field inspection:", error);
    return res.status(500).json({ message: "Failed to submit field inspection." });
  }
};
