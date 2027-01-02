// backend/src/controllers/issue.controller.ts
import { Request, Response } from "express";
import { PrismaClient, UserRole, IssueStatus } from "@prisma/client";
import { createFieldSlug, normalizeFieldSlug } from "../utils/fieldSlug";

const prisma = new PrismaClient();

// Custom type for authenticated requests
type AuthenticatedRequest = Request & { user: { id: string; role: UserRole } };

// Helper to safely get query params as string
function normalizeQueryParam(
  param: string | string[] | undefined,
): string | undefined {
  if (!param) return undefined;
  return Array.isArray(param) ? param[0] : param;
}

// ======================
// USERS: CREATE ISSUE
// ======================
export const createIssue = async (req: Request, res: Response) => {
  const user = (req as AuthenticatedRequest).user;
  const { title, description, fieldId, slotId, attachments, email, phone, category } = req.body;
  const reporterEmail = String(email || "").trim().toLowerCase();
  const reporterPhone = String(phone || "").trim();
  if (!title || !description || !fieldId || !slotId || !reporterEmail) {
    res
      .status(400)
      .json({ message: "Email, title, description, fieldId and slotId are required." });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) {
    res.status(400).json({ message: "Provide a valid email address." });
    return;
  }
  if (category && !["booking", "payment", "technical"].includes(String(category))) {
    res.status(400).json({ message: "Select a valid issue category." });
    return;
  }
  if (reporterPhone && !/^(\+251|0)9\d{8}$/.test(reporterPhone.replace(/[\s-]/g, ""))) {
    res.status(400).json({ message: "Provide a valid Ethiopian phone number." });
    return;
  }

  try {
    const [field, slot] = await Promise.all([
      prisma.field.findUnique({ where: { id: String(fieldId) }, select: { id: true } }),
      prisma.slot.findUnique({ where: { id: String(slotId) }, select: { id: true, fieldId: true } }),
    ]);
    if (!field || !slot || slot.fieldId !== field.id) {
      return res.status(400).json({ message: "The selected slot does not belong to this field." });
    }
    const issue = await prisma.issue.create({
      data: {
        title,
        description,
        fieldId,
        slotId,
        attachments,
        reporterEmail,
        reporterPhone: reporterPhone ? reporterPhone.replace(/[\s-]/g, "") : null,
        category: category ? String(category) : null,
        userId: user?.id,
      },
    });

    res.status(201).json(issue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create issue" });
  }
};

// ======================
// ADMIN: ASSIGN / REASSIGN ISSUE
// ======================
export const assignIssue = async (req: Request, res: Response) => {
  const user = (req as AuthenticatedRequest).user;
  if (!user || user.role !== UserRole.Admin) {
    res.status(403).json({ message: "Unauthorized" });
    return;
  }

  const { issueId } = req.params as { issueId: string };
  const { agentId } = req.body;

  if (!agentId) {
    res.status(400).json({ message: "agentId is required" });
    return;
  }

  try {
    const agent = await prisma.user.findFirst({
      where: { id: String(agentId), role: UserRole.Agent },
      select: { id: true },
    });
    if (!agent) {
      res.status(404).json({ message: "Selected agent was not found." });
      return;
    }

    const existingIssue = await prisma.issue.findUnique({
      where: { id: issueId },
      select: { id: true, status: true, category: true },
    });
    if (!existingIssue) {
      res.status(404).json({ message: "Issue not found." });
      return;
    }
    if (existingIssue.category !== "technical") {
      res.status(403).json({ message: "Only system/technical issues may be assigned to an agent." });
      return;
    }
    if (existingIssue.status === IssueStatus.RESOLVED) {
      res.status(409).json({ message: "A resolved issue cannot be reassigned." });
      return;
    }

    const issue = await prisma.issue.update({
      where: { id: issueId },
      data: { agentId: agent.id, status: IssueStatus.IN_PROGRESS },
    });
    res.json(issue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to assign issue" });
  }
};

// ======================
// ADMIN: RESOLVE ISSUE
// ======================
export const resolveIssue = async (req: Request, res: Response) => {
  const user = (req as AuthenticatedRequest).user;
  if (!user || (user.role !== UserRole.Admin && user.role !== UserRole.Owner && user.role !== UserRole.Agent)) {
    res.status(403).json({ message: "Only the field owner or admin may resolve an issue." });
    return;
  }

  const { issueId } = req.params as { issueId: string };

  try {
    const existing = await prisma.issue.findUnique({
      where: { id: issueId },
      select: { id: true, category: true, agentId: true, field: { select: { ownerId: true } } },
    });
    if (!existing) return res.status(404).json({ message: "Issue not found." });
    if (user.role === UserRole.Owner && existing.field.ownerId !== user.id) {
      return res.status(403).json({ message: "You cannot manage another field's issues." });
    }
    if (user.role === UserRole.Owner && existing.category === "technical") {
      return res.status(403).json({ message: "System issues are handled by Kuas-Meda support." });
    }
    if (user.role === UserRole.Agent && (existing.category !== "technical" || existing.agentId !== user.id)) {
      return res.status(403).json({ message: "You can only resolve system issues assigned to you." });
    }
    const issue = await prisma.issue.update({
      where: { id: issueId },
      data: { status: IssueStatus.RESOLVED },
    });
    res.json(issue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to resolve issue" });
  }
};

// ======================
// GET ISSUES BASED ON ROLE
// ======================
export const getIssues = async (req: Request, res: Response) => {
  const user = (req as AuthenticatedRequest).user;
  if (!user) {
    res.status(403).json({ message: "Unauthorized" });
    return;
  }

  try {
    let issues;

    switch (user.role) {
      case UserRole.Admin:
        issues = await prisma.issue.findMany({
          include: { user: { select: { id: true, full_name: true, email: true, phone: true } }, agent: { select: { id: true, full_name: true, email: true } }, field: true, slot: true },
        });
        break;

      case UserRole.Agent:
        issues = await prisma.issue.findMany({
          where: { agentId: user.id, category: "technical" },
          include: { user: true, agent: true, field: true, slot: true },
        });
        break;

      case UserRole.Owner: {
        const requestedSlug = normalizeQueryParam(req.query.fieldSlug as string | string[] | undefined)?.trim().toLowerCase();
        if (!requestedSlug) return res.status(400).json({ message: "Field website slug is required." });
        const publicFields = await prisma.field.findMany({
          where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved" } },
          select: { id: true, ownerId: true, field_name: true },
        });
        const counts = new Map<string, number>();
        publicFields.forEach((field) => {
          const base = normalizeFieldSlug(field.field_name);
          counts.set(base, (counts.get(base) ?? 0) + 1);
        });
        const selected = publicFields.find((field) =>
          createFieldSlug(field.field_name, field.id, (counts.get(normalizeFieldSlug(field.field_name)) ?? 0) > 1) === requestedSlug
        );
        if (!selected) return res.status(404).json({ message: "Field website not found." });
        if (selected.ownerId !== user.id) return res.status(403).json({ message: "You do not own this field website." });
        issues = await prisma.issue.findMany({
          where: { fieldId: selected.id, OR: [{ category: null }, { category: { not: "technical" } }] },
          include: { user: true, field: true, slot: true },
          orderBy: { createdAt: "desc" },
        });
        break;
      }

      default:
        res.status(403).json({ message: "Unauthorized" });
        return;
    }

    res.json(issues);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch issues" });
  }
};

export const getAgents = async (req: Request, res: Response) => {
  const user = (req as AuthenticatedRequest).user;
  if (!user || user.role !== UserRole.Admin) {
    res.status(403).json({ message: "Unauthorized" });
    return;
  }

  try {
    const agents = await prisma.user.findMany({
      where: { role: UserRole.Agent },
      select: {
        id: true,
        full_name: true,
      },
      orderBy: { full_name: "asc" },
    });
    res.json(agents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch agents" });
  }
};
