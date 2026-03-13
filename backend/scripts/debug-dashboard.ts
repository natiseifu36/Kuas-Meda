/**
 * Debug script: Test dashboard API flow
 * Run: npx ts-node scripts/debug-dashboard.ts
 */
import "dotenv/config";
import jwt from "jsonwebtoken";
import prisma from "../src/config/prisma";

const JWT_SECRET = process.env.JWT_SECRET || "supersecret";
const API_BASE = "http://localhost:5000";

async function main() {
  console.log("=== Dashboard API Debug ===\n");

  // 1. Find an Admin user
  const admin = await prisma.user.findFirst({ where: { role: "Admin" } });
  if (!admin) {
    console.log("❌ No Admin user found in database.");
    console.log("   Create one: UPDATE \"User\" SET role = 'Admin' WHERE email = 'your@email.com';");
    process.exit(1);
  }
  console.log("✓ Found Admin:", admin.email);

  // 2. Create JWT with role
  const token = jwt.sign(
    { id: admin.id, email: admin.email, role: admin.role },
    JWT_SECRET,
    { expiresIn: "1h" }
  );
  console.log("✓ JWT created (with role)\n");

  // 3. Call dashboard API
  console.log("Calling GET /api/admin/dashboard...");
  try {
    const res = await fetch(`${API_BASE}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log("Status:", res.status, res.statusText);
    const text = await res.text();
    console.log("Response (first 500 chars):", text.slice(0, 500));

    if (res.ok) {
      const data = JSON.parse(text);
      console.log("\n✓ Dashboard data keys:", Object.keys(data));
      console.log("  owners:", data.owners);
      console.log("  fields:", data.fields);
    } else {
      console.log("\n❌ API failed. Full response:", text);
    }
  } catch (err) {
    console.error("❌ Request failed:", err);
  }

  await prisma.$disconnect();
}

main();
