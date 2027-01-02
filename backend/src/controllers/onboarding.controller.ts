import { Request, Response } from "express";
import prisma from "../config/prisma";

export async function publishOwnerAgreement(req: Request, res: Response) {
  const version = String(req.body?.version || "").trim();
  const content = String(req.body?.content || "").trim();
  if (!version || !content) return res.status(400).json({ message: "Agreement version and full approved terms are required." });
  if (version.length > 40 || content.length < 100) return res.status(400).json({ message: "Provide a version (maximum 40 characters) and complete agreement text (at least 100 characters)." });
  try {
    const agreement = await prisma.$transaction(async (tx) => {
      await tx.ownerAgreementTemplate.updateMany({ where: { isActive: true }, data: { isActive: false } });
      return tx.ownerAgreementTemplate.upsert({
        where: { version },
        update: { content, isActive: true, approvedAt: new Date() },
        create: { version, content, isActive: true },
      });
    });
    return res.status(201).json({ message: "Agreement published and active for new owner registrations.", agreement });
  } catch (error) {
    console.error("Could not publish owner agreement:", error);
    return res.status(500).json({ message: "Could not publish the owner agreement." });
  }
}

export async function getOwnerAgreementAdmin(_req: Request, res: Response) {
  try {
    const agreements = await prisma.ownerAgreementTemplate.findMany({ orderBy: { approvedAt: "desc" } });
    return res.json(agreements);
  } catch (error) {
    console.error("Could not load owner agreements:", error);
    return res.status(500).json({ message: "Could not load owner agreements." });
  }
}

export async function recordOwnerVisitCompletion(req: Request, res: Response) {
  const agentId = (req as any).user?.id as string | undefined;
  const ownerId = String(req.params.ownerId || "");
  const paperAgreementSigned = req.body?.paperAgreementSigned === true;
  const trainingCompleted = req.body?.trainingCompleted === true;
  const trainedEmployeeCount = Number(req.body?.trainedEmployeeCount);
  if (!agentId) return res.status(401).json({ message: "Unauthorized." });
  if (!ownerId) return res.status(400).json({ message: "Owner ID is required." });
  if (!paperAgreementSigned || !trainingCompleted || trainedEmployeeCount !== 2) {
    return res.status(400).json({ message: "Confirm the paper agreement was signed and training was completed for the owner and exactly two employees." });
  }
  try {
    const assigned = await prisma.field.findFirst({ where: { ownerId, assignedAgentId: agentId }, select: { id: true } });
    if (!assigned) return res.status(403).json({ message: "You are not assigned to this owner's field inspection." });
    const ownerRecord = await prisma.user.findFirst({
      where: { id: ownerId, role: "Owner", approval: "pending" },
      select: { paperAgreementSignedAt: true, trainingCompletedAt: true },
    });
    if (!ownerRecord) return res.status(404).json({ message: "Pending owner not found." });
    if (ownerRecord.paperAgreementSignedAt || ownerRecord.trainingCompletedAt) {
      return res.status(409).json({ message: "Owner visit completion has already been recorded." });
    }
    const fields = await prisma.field.findMany({
      where: { ownerId },
      select: { onboardingStatus: true, inspections: { orderBy: { inspectedAt: "desc" }, take: 1, select: { status: true } } },
    });
    if (!fields.length || fields.some((field) => field.onboardingStatus !== "INSPECTED" || field.inspections[0]?.status !== "PASSED")) {
      return res.status(409).json({ message: "Complete and pass every field inspection before recording the paper agreement and training." });
    }
    const owner = await prisma.user.updateMany({
      where: { id: ownerId, role: "Owner", approval: "pending", paperAgreementSignedAt: null, trainingCompletedAt: null },
      data: { paperAgreementSignedAt: new Date(), trainingCompletedAt: new Date(), trainedEmployeeCount, onboardingCompletedByAgentId: agentId },
    });
    if (!owner.count) return res.status(404).json({ message: "Pending owner not found." });
    return res.json({ message: "Paper agreement and owner/employee training recorded." });
  } catch (error) {
    console.error("Could not record owner visit completion:", error);
    return res.status(500).json({ message: "Could not save visit completion." });
  }
}
