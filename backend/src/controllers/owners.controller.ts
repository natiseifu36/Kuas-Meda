// backend/src/controllers/owners.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import otpService from "../services/otp.service";
import emailService from "../services/email.service";
import { hashPassword } from "../config/hash";
import { FieldInspectionStatus, FieldOnboardingStatus } from "@prisma/client";
const { getOwnerApprovalBlockers, getOwnerCompletionBlockers } = require("../services/owner-approval.rules.cjs");

export interface PendingOwner {
  id: string;
  full_name: string;
  createdAt: string;
  approval: "pending" | "approved" | "rejected";
  inspectionVerifiedAt: string | null;
  agreementAcceptedAt: string | null;
}

export const getPendingOwnersService = async (_req: Request, res: Response) => {
  try {
    const owners = await prisma.user.findMany({
      where: { role: "Owner", approval: "pending" },
      select: {
        id: true,
        full_name: true,
        createdAt: true,
        approval: true,
        inspectionVerifiedAt: true,
        agreementAcceptedAt: true,
        onlineAgreementAcceptedAt: true,
        onlineAgreementVersion: true,
        paperAgreementSignedAt: true,
        trainingCompletedAt: true,
        trainedEmployeeCount: true,
        onboardingCompletedByAgent: { select: { id: true, full_name: true } },
        fields: {
          select: {
            id: true, field_name: true, field_location: true, hasFloodlights: true, hasShower: true, hasLockerRoom: true,
            capacity: true, size: true, onboardingStatus: true,
            assignedAgent: { select: { id: true, full_name: true } },
            inspections: {
              orderBy: { inspectedAt: "desc" },
              include: { agent: { select: { id: true, full_name: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    res.json(owners.map((owner) => ({
      ...owner,
      createdAt: owner.createdAt.toISOString(),
      inspectionVerifiedAt: owner.inspectionVerifiedAt?.toISOString() ?? null,
      agreementAcceptedAt: owner.agreementAcceptedAt?.toISOString() ?? null,
      onlineAgreementAcceptedAt: owner.onlineAgreementAcceptedAt?.toISOString() ?? null,
      onlineAgreementVersion: owner.onlineAgreementVersion,
      paperAgreementSignedAt: owner.paperAgreementSignedAt?.toISOString() ?? null,
      trainingCompletedAt: owner.trainingCompletedAt?.toISOString() ?? null,
      trainedEmployeeCount: owner.trainedEmployeeCount,
    })));
  } catch (error) {
    console.error("Error fetching pending owners:", error);
    res.status(500).json({ message: "Failed to fetch pending owners" });
  }
};

export const getApprovedOwnersService = async (_req: Request, res: Response) => {
  try {
    const owners = await prisma.user.findMany({
      where: { role: "Owner", approval: "approved" },
      select: { id: true, full_name: true },
      orderBy: { full_name: "asc" },
    });
    res.json(owners);
  } catch (error) {
    console.error("Error fetching approved owners:", error);
    res.status(500).json({ message: "Failed to fetch approved owners" });
  }
};

// Admin records that the owner has signed/accepted the formal agreement.
export const recordOwnerAgreement = async (_req: Request, res: Response) => {
  return res.status(409).json({
    message: "Manual admin recording is disabled. The owner must accept the approved agreement through the owner signing workflow.",
  });
};

export const approveOwner = async (req: Request, res: Response) => {
  const ownerId = String(req.params.id || "");
  if (!ownerId) return res.status(400).json({ message: "Owner ID is required." });

  try {
    const owner = await prisma.user.findFirst({
      where: { id: ownerId, role: "Owner", approval: "pending" },
      select: {
        id: true, full_name: true, email: true,
        inspectionVerifiedAt: true, agreementAcceptedAt: true,
        onlineAgreementAcceptedAt: true, onlineAgreementVersion: true,
        paperAgreementSignedAt: true, trainingCompletedAt: true, trainedEmployeeCount: true,
      },
    });
    if (!owner) return res.status(404).json({ message: "Pending owner not found." });

    const fields = await prisma.field.findMany({
      where: { ownerId },
      select: {
        id: true,
        onboardingStatus: true,
        inspections: { orderBy: { inspectedAt: "desc" }, take: 1, select: { status: true } },
      },
    });
    const fieldBlockers = getOwnerApprovalBlockers(fields);
    if (fieldBlockers.length) {
      return res.status(409).json({
        message: "Every registered field must be in the inspected state and have a latest passing physical inspection before owner approval.",
        fields: fieldBlockers,
      });
    }
    const completionBlockers = getOwnerCompletionBlockers(owner);
    if (completionBlockers.length) {
      return res.status(409).json({
        message: "The online agreement, signed paper agreement, and training for the owner plus exactly two employees must all be complete before final approval.",
        blockers: completionBlockers,
      });
    }

    const otp = otpService.generateOtp(6);
    const hashedPassword = await hashPassword(otp);
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.user.updateMany({
        where: { id: ownerId, role: "Owner", approval: "pending", onlineAgreementAcceptedAt: { not: null }, paperAgreementSignedAt: { not: null }, trainingCompletedAt: { not: null }, trainedEmployeeCount: 2 },
        data: { approval: "approved", password: hashedPassword, first_login: true, inspectionVerifiedAt: new Date() },
      });
      if (result.count) {
        await tx.field.updateMany({
          where: { ownerId, onboardingStatus: FieldOnboardingStatus.INSPECTED },
          data: { onboardingStatus: FieldOnboardingStatus.APPROVED },
        });
      }
      return result;
    });
    if (!updated.count) {
      return res.status(409).json({ message: "Owner approval requirements changed. Refresh and try again." });
    }

    if (owner.email) {
      try {
        const frontendUrl = (process.env.FRONTEND_URL || "https://kuas-meda.netlify.app").replace(/\/+$/, "");
        const loginUrl = frontendUrl + "/login";
        const safeOwnerName = owner.full_name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
        await emailService.sendEmail({
          from: process.env.FROM_EMAIL,
          to: owner.email,
          subject: "Your Kuas-Meda Field Has Been Approved",
          text: "Hello " + owner.full_name + ", your field registration has been approved. Sign in at " + loginUrl + " using your temporary password: " + otp + ". You will be asked to change it after signing in.",
          html: '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172033;line-height:1.6"><h2 style="color:#15803d">Your field is approved!</h2><p>Hello ' + safeOwnerName + ',</p><p>Your Kuas-Meda field registration has been approved. You can now sign in to manage your field and bookings.</p><p style="margin:24px 0"><a href="' + loginUrl + '" style="display:inline-block;background:#15803d;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600">Log in to Kuas-Meda</a></p><p>Your temporary password:</p><p style="font-size:24px;font-weight:700;letter-spacing:2px;background:#f1f5f9;padding:14px;border-radius:8px;display:inline-block">' + otp + '</p><p>For security, change this password immediately after signing in.</p><p>If the button does not work, copy this link into your browser:<br/><a href="' + loginUrl + '">' + loginUrl + '</a></p><p>Regards,<br/><strong>Kuas-Meda Team</strong></p></div>',
        });
      } catch (emailError) {
        console.error("Owner approved but temporary-password email failed:", emailError);
        return res.status(202).json({
          message: "Owner approved, but the temporary-password email failed. Admin must arrange secure credential delivery.",
          owner: { id: owner.id, full_name: owner.full_name, email: owner.email, approval: "approved" },
        });
      }
    }

    return res.json({
      message: "Owner approved and temporary password email sent.",
      owner: { id: owner.id, full_name: owner.full_name, email: owner.email, approval: "approved" },
    });
  } catch (error) {
    console.error("Error approving owner:", error);
    return res.status(500).json({ message: "Failed to approve owner." });
  }
};

export const rejectOwner = async (req: Request, res: Response) => {
  const ownerId = String(req.params.id || "");
  if (!ownerId) return res.status(400).json({ message: "Owner ID is required." });

  try {
    const result = await prisma.user.updateMany({
      where: { id: ownerId, role: "Owner", approval: "pending" },
      data: { approval: "rejected" },
    });
    if (!result.count) return res.status(404).json({ message: "Pending owner not found." });
    const owner = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, full_name: true, email: true, approval: true, createdAt: true },
    });
    if (!owner) return res.status(404).json({ message: "Owner not found." });

    if (owner.email) {
      try {
        await emailService.sendEmail({
          from: process.env.FROM_EMAIL,
          to: owner.email,
          subject: "Your Request Has Been Rejected",
          html: `<h2>Hello ${owner.full_name},</h2><p>We regret to inform you that your request has been rejected.</p><p>If you have questions, contact support.</p><strong>Kuas-Meda Team</strong>`,
        });
      } catch (emailError) {
        console.error("Rejection email failed:", emailError);
      }
    }

    return res.json({ message: "Owner rejected.", owner });
  } catch (error) {
    console.error("Error rejecting owner:", error);
    return res.status(500).json({ message: "Failed to reject owner." });
  }
};


// Admin assigns a specific pending field to an active agent for physical inspection.
export const assignFieldInspectionAgent = async (req: Request, res: Response) => {
  const fieldId = String(req.params.fieldId || "");
  const agentId = String(req.body?.agentId || "");
  if (!fieldId || !agentId) return res.status(400).json({ message: "Field ID and agent ID are required." });
  try {
    const [field, agent] = await Promise.all([
      prisma.field.findFirst({
        where: { id: fieldId, owner: { role: "Owner" } },
        select: { id: true, onboardingStatus: true },
      }),
      prisma.user.findFirst({ where: { id: agentId, role: "Agent" }, select: { id: true, full_name: true } }),
    ]);
    if (!field) return res.status(404).json({ message: "Owner field not found." });
    if (!agent) return res.status(404).json({ message: "Agent not found." });
    if (field.onboardingStatus === FieldOnboardingStatus.INSPECTED ||
        field.onboardingStatus === FieldOnboardingStatus.APPROVED) {
      return res.status(409).json({ message: "This field has already passed inspection." });
    }
    const updated = await prisma.field.update({
      where: { id: fieldId },
      data: { assignedAgentId: agentId, onboardingStatus: FieldOnboardingStatus.INSPECTION_IN_PROGRESS },
      select: { id: true, field_name: true, assignedAgentId: true, onboardingStatus: true },
    });
    return res.json({ message: "Agent assigned to field inspection.", field: updated, agent });
  } catch (error) {
    console.error("Error assigning field inspection:", error);
    return res.status(500).json({ message: "Failed to assign agent." });
  }
};


// Admin approves a newly inspected field owned by an already-approved owner.
export const approveInspectedField = async (req: Request, res: Response) => {
  const fieldId = String(req.params.fieldId || "");
  if (!fieldId) return res.status(400).json({ message: "Field ID is required." });
  try {
    const field = await prisma.field.findUnique({
      where: { id: fieldId },
      include: {
        owner: { select: { approval: true, role: true } },
        inspections: { orderBy: { inspectedAt: "desc" }, take: 1, select: { status: true } },
      },
    });
    if (!field) return res.status(404).json({ message: "Field not found." });
    if (field.owner.role !== "Owner" || field.owner.approval !== "approved") {
      return res.status(409).json({ message: "The owner must be approved before approving an additional field." });
    }
    if (field.onboardingStatus !== FieldOnboardingStatus.INSPECTED ||
        field.inspections[0]?.status !== FieldInspectionStatus.PASSED) {
      return res.status(409).json({ message: "The field must remain in the inspected state and have a latest passing physical inspection first." });
    }
    const updated = await prisma.field.update({
      where: { id: fieldId },
      data: { onboardingStatus: FieldOnboardingStatus.APPROVED },
      select: { id: true, field_name: true, onboardingStatus: true },
    });
    return res.json({ message: "Field approved for public booking.", field: updated });
  } catch (error) {
    console.error("Error approving inspected field:", error);
    return res.status(500).json({ message: "Failed to approve field." });
  }
};
