import * as bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

/**
 * Generates the hash of a password.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Removes sensitive fields (like password_hash) from an object.
 */
// Uses a generic type to be compatible with Prisma.
export function excludeSensitiveFields<T extends { password_hash: string }>(
  user: T
): Omit<T, "password_hash"> {
  const { password_hash, ...rest } = user;
  return rest as Omit<T, "password_hash">;
}
