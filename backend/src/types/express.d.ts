// backend/src/types/express.d.ts
import { UserRole } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: UserRole;
      };
    }
  }
}

export {}; // ✅ ensures this file is treated as a module
