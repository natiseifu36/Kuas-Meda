// backend/src/controllers/owners.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import otpService from "../services/otp.service";
import emailService from "../services/email.service";
import { hashPassword } from "../config/hash";

export interface PendingOwner {
  id: string;
  full_name: string;
  createdAt: string;
  approval: "pending" | "approved" | "rejected";
}

// Fetch all pending owners
export const getPendingOwnersService = async (req: Request, res: Response) => {
  try {
    const owners = await prisma.user.findMany({
      where: { role: "Owner", approval: "pending" },
      select: {
        id: true,
        full_name: true,
        createdAt: true,
        approval: true,
        email: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const pendingOwners: PendingOwner[] = owners.map((o) => ({
      id: o.id,
      full_name: o.full_name,
      createdAt: o.createdAt.toISOString(),
      approval: o.approval as "pending" | "approved" | "rejected",
    }));

    res.json(pendingOwners);
  } catch (error) {
    console.error("Error fetching pending owners:", error);
    res.status(500).json({ message: "Failed to fetch pending owners" });
  }
};

// Approve owner
export const approveOwner = async (req: Request, res: Response) => {
  const ownerId = Array.isArray(req.params.id)
    ? req.params.id[0]
    : req.params.id;

  if (!ownerId)
    return res.status(400).json({ message: "Owner ID is required" });

  try {
    const otp = otpService.generateOtp(6);
    const hashedPassword = await hashPassword(otp);

    const owner = await prisma.user.update({
      where: { id: ownerId },
      data: {
        approval: "approved",
        password: hashedPassword,
        first_login: true,
      },
    });

    if (owner.email) {
      try {
        await emailService.sendEmail({
          from: process.env.FROM_EMAIL,
          to: owner.email,
          subject: "Your Request Has Been Approved 🎉",
          html: `
            <h2>Hello ${owner.full_name},</h2>
            <p>Your Request has been approved.</p>
            <p>Your temporary password is:</p>
            <h1>${otp}</h1>
            <p>Please log in and change your password immediately.</p>
            <br/>
            <strong>Kuas-Meda Team</strong>
          `,
        });
      } catch (emailError) {
        console.error("Email failed but owner approved:", emailError);
      }
    }

    const { password: _password, ...safeOwner } = owner;
    res.json({ message: "Owner approved and temporary password email attempted", owner: safeOwner });
  } catch (error) {
    console.error("Error approving owner:", error);
    res.status(500).json({ message: "Failed to approve owner" });
  }
};

// Reject owner
export const rejectOwner = async (req: Request, res: Response) => {
  const ownerId = Array.isArray(req.params.id)
    ? req.params.id[0]
    : req.params.id;

  if (!ownerId)
    return res.status(400).json({ message: "Owner ID is required" });

  try {
    const owner = await prisma.user.update({
      where: { id: ownerId },
      data: { approval: "rejected" },
    });

    if (owner.email) {
      try {
        await emailService.sendEmail({
          from: process.env.FROM_EMAIL,
          to: owner.email,
          subject: "Your Request Has Been Rejected",
          html: `
            <h2>Hello ${owner.full_name},</h2>
            <p>We regret to inform you that your request has been rejected.</p>
            <p>If you have any questions, please contact support.</p>
            <br/>
            <strong>Kuas-Meda Team</strong>
          `,
        });
      } catch (emailError) {
        console.error("Rejection email failed but owner rejected:", emailError);
      }
    }

    res.json({ message: "Owner rejected and email sent", owner });
  } catch (error) {
    console.error("Error rejecting owner:", error);
    res.status(500).json({ message: "Failed to reject owner" });
  }
};
