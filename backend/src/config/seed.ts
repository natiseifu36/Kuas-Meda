// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function hashPassword(password: string) {
  return await bcrypt.hash(password, 10);
}

async function main() {
  const password = await hashPassword("admin@123");

  await prisma.user.create({
    data: {
      full_name: "System Admin",
      email: "admin@example.com",
      phone: "0989949136",
      additional_phone: "0913810250",
      password,
      role: "Admin",
      approval: "approved",
      first_login: false,
    },
  });

  console.log("✅ Admin user created");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
