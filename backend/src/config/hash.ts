import bcrypt from "bcryptjs";

/**
 * Hash a plain text password
 * @param password - the password to hash
 * @param saltRounds - optional, default 10
 * @returns hashed password string
 */
export async function hashPassword(
  password: string,
  saltRounds = 10,
): Promise<string> {
  if (!password) throw new Error("Password is required for hashing");
  const hashed = await bcrypt.hash(password, saltRounds);
  return hashed;
}

/**
 * Compare a plain password with a hashed password
 * @param password - plain text password
 * @param hashedPassword - hashed password from DB
 * @returns true if match, false otherwise
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}
