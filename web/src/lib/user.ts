"use server";
import { cookies } from "next/headers";
import { verifyToken, JwtPayload } from "@/lib/auth";

interface UserData {
  name: string;
  email: string;
  role: string;
}

/**
 * Attempts to fetch, verify, and return user data from the 'auth-token' cookie.
 * This function is designed to be called in Server Components (layout/page)
 * and will be automatically cached by Next.js across a single render.
 * @returns The user data (name, email, role) or null if the token is invalid/missing.
 */
export async function getSessionUserData(): Promise<UserData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    return null; // Token not found
  }

  try {
    // 1. Decodes and verifies the token's signature.
    // Use 'await' if your verifyToken function is asynchronous.
    const userPayload = verifyToken(token);

    // 2. Ensures the payload is valid and contains the expected fields.
    if (userPayload) {
      const { name, email, role } = userPayload as JwtPayload;

      return {
        name: name || "User Name Missing",
        email: email || "user.email@missing.com",
        role: role || "Role Missing",
      };
    }
  } catch (error) {
    // Occurs if the token is expired or invalid (wrong signature)
    console.error("Authentication token verification failed:", error);
    // In case of verification failure, we treat it as unauthenticated
    return null;
  }

  return null;
}
