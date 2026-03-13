// backend/src/controllers/issue.controller.ts
import { Request, Response } from "express";
import { getIssuesForUser, updateIssueStatus } from "../services/issue.service";
import { UserRole, IssueStatus } from "@prisma/client";

interface AuthRequest extends Request {
  user?: { id: string; role: UserRole };
}

// Fetch issues for logged-in user
export const fetchIssues = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const issues = await getIssuesForUser(user.id, user.role);
    res.json(issues);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch issues" });
  }
};

// Change issue status (and optionally assign agent)
export const changeIssueStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!id || Array.isArray(id))
      return res.status(400).json({ message: "Invalid issue id" });

    const { status, agentId } = req.body;

    // Validate status
    if (!["OPEN", "IN_PROGRESS", "RESOLVED"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const updated = await updateIssueStatus(id, status as IssueStatus, agentId);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update issue" });
  }
};