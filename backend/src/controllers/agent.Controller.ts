// backend/src/controllers/agent.Controller.ts
import { Response } from "express";
import prisma from "../config/prisma";
import { UserRole, IssueStatus } from "@prisma/client";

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