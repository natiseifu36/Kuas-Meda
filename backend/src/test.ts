// backend/src/testDbConnection.ts

import prisma from "./config/prisma";

async function testConnection() {
  try {
    // Try fetching 1 user from the database
    const users = await prisma.user.findMany({ take: 1 });
    console.log("Database connection successful!");
    console.log("Sample user:", users);
  } catch (err) {
    console.error("Database connection failed:", err);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
