// backend/src/services/issue.service.ts
import { PrismaClient, IssueStatus, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

// User creates an issue
export async function createIssue(data: {
  title: string;
  description: string;
  fieldId: string;
  slotId: string;
  userId: string;
  attachments?: any;
}) {
  return prisma.issue.create({
    data: {
      ...data,
      status: IssueStatus.OPEN,
    },
  });
}

// Admin assigns an issue to an agent
export async function assignIssue(issueId: string, agentId: string) {
  return prisma.issue.update({
    where: { id: issueId },
    data: {
      agentId,
      status: IssueStatus.IN_PROGRESS,
    },
  });
}

// Admin closes the issue
export async function closeIssue(issueId: string) {
  return prisma.issue.update({
    where: { id: issueId },
    data: { status: IssueStatus.RESOLVED },
  });
}

// Get issues based on role
export async function getIssues(user: { id: string; role: UserRole }) {
  if (user.role === "Admin") {
    return prisma.issue.findMany({
      include: { user: true, agent: true, field: true, slot: true },
    });
  }
  if (user.role === "Agent") {
    return prisma.issue.findMany({
      where: { agentId: user.id },
      include: { user: true, field: true, slot: true },
    });
  }
  if (user.role === "Owner") {
    // Issues for fields owned by this user
    return prisma.issue.findMany({
      where: { field: { ownerId: user.id } },
      include: { user: true, agent: true, slot: true },
    });
  }
  return [];
}

// Get single issue
export async function getIssueById(issueId: string) {
  return prisma.issue.findUnique({
    where: { id: issueId },
    include: { user: true, agent: true, field: true, slot: true },
  });
}
