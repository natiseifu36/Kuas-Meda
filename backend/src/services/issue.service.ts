// backend/src/services/issue.service.ts
import prisma from "../config/prisma";
import { UserRole, IssueStatus } from "@prisma/client";

// Fetch issues based on user role
export const getIssuesForUser = async (userId: string, role: UserRole) => {
  if (role === "Admin") {
    return prisma.issue.findMany({
      include: { user: true, agent: true, field: true },
    });
  } else if (role === "Agent") {
    return prisma.issue.findMany({
      where: { agentId: userId },
      include: { user: true, agent: true, field: true },
    });
  } else if (role === "Owner") {
    return prisma.issue.findMany({
      where: { userId },
      include: { user: true, agent: true, field: true },
    });
  } else {
    return [];
  }
};

// Update issue status and optionally assign agent
export const updateIssueStatus = async (
  issueId: string,
  status: IssueStatus,
  agentId?: string,
) => {
  return prisma.issue.update({
    where: { id: issueId },
    data: {
      status,
      ...(agentId ? { agentId } : {}),
    },
    include: { user: true, agent: true, field: true },
  });
};