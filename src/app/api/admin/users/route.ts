import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const updateUserStatusSchema = z.object({
  userId: z.string().min(1),
  accountStatus: z.enum(["active", "pending_review", "suspended"]),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role");
    const status = searchParams.get("status");

    const filter: Record<string, string> = {};
    if (role) filter.role = role;
    if (status) filter.accountStatus = status;

    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    return ok(users);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["admin"]);
    const body = await req.json();
    const parsed = updateUserStatusSchema.parse(body);

    if (parsed.userId === session.user.id && parsed.accountStatus === "suspended") {
      throw new AppError("Administrators cannot suspend their own account", 400);
    }

    await connectDB();
    if (parsed.accountStatus === "suspended") {
      const target = await User.findById(parsed.userId);
      if (target?.role === "admin") {
        const activeAdmins = await User.countDocuments({
          role: "admin",
          accountStatus: "active",
        });
        if (activeAdmins <= 1) {
          throw new AppError("Cannot suspend the final active administrator", 400);
        }
      }
    }

    const user = await User.findByIdAndUpdate(
      parsed.userId,
      { $set: { accountStatus: parsed.accountStatus } },
      { new: true }
    ).lean();

    if (!user) throw new AppError("User not found", 404);
    return ok(user);
  } catch (error) {
    return handleApiError(error);
  }
}
