// backend/src/services/admin.service.ts
import prisma from "../config/prisma";

// Get all owners
export const getAllOwnersService = async () => {
  const owners = await prisma.user.findMany({
    where: { role: "Owner" },
    select: {
      id: true,
      full_name: true,
      email: true,
      createdAt: true,
      approval: true, 
    }, 
  });
  return owners;
};

// Approve an owner
export const approveOwnerService = async (ownerId: string) => {
  const owner = await prisma.user.update({
    where: { id: ownerId },
    data: { approval: "approved" },
  });
  return owner;
};

// Reject an owner
export const rejectOwnerService = async (ownerId: string) => {
  const owner = await prisma.user.update({
    where: { id: ownerId },
    data: { approval: "rejected" },
  });
  return owner;
};
