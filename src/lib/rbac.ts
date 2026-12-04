import { auth } from "@/lib/auth";
import { AppError } from "@/lib/api-response";
import { UserRole } from "@/models/User";

/**
 * Ensures the request has an authenticated non-suspended session.
 */
export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new AppError("Authentication required", 401);
  }
  if (session.user.accountStatus === "suspended") {
    throw new AppError("Account is suspended", 403);
  }
  return session;
}

/**
 * Ensures the authenticated user holds one of the allowed roles.
 */
export async function requireRole(allowedRoles: UserRole[]) {
  const session = await requireAuth();
  if (!allowedRoles.includes(session.user.role)) {
    throw new AppError("Forbidden: insufficient permissions", 403);
  }
  return session;
}
