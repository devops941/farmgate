import bcrypt from "bcryptjs";
import { User } from "@/models/User";

export const DEFAULT_ADMIN_EMAIL = process.env.DEFAULT_ADMIN_EMAIL || "admin@gmail.com";
const DEFAULT_ADMIN_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123";

declare global {
  var farmgateAdminBootstrapped: boolean | undefined;
}

/**
 * Ensures the default Super Admin account exists on database connection.
 */
export async function ensureDefaultAdmin(force = false): Promise<void> {
  if (!force && globalThis.farmgateAdminBootstrapped) return;

  const existing = await User.findOne({ email: DEFAULT_ADMIN_EMAIL.toLowerCase() }).select("_id");
  if (!existing) {
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
    await User.create({
      name: "Super Admin",
      email: DEFAULT_ADMIN_EMAIL.toLowerCase(),
      passwordHash,
      role: "admin",
      accountStatus: "active",
    });
  }

  globalThis.farmgateAdminBootstrapped = true;
}
