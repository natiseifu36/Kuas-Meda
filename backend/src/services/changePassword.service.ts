// backend/src/services/changePassword.service.ts
import prisma from "../config/prisma";
import { hashPassword, verifyPassword } from "../config/hash";
import { generateSlotsForOwner } from "./slot.service";
export const changeUserPassword = async (
  userId: string,
  newPassword: string,
  oldPassword?: string,
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) throw new Error("User not found");

  if (oldPassword) {
    const match = await verifyPassword(oldPassword, user.password!);

    if (!match) throw new Error("Old password is incorrect");
  }

  const hashedPassword = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword, first_login: false },
  });

  try {
    await generateSlotsForOwner(userId);
  } catch (err) {
    console.error("Slot generation failed:", err);
  }

  return { message: "Password changed successfully" };
};
