import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { requireAuth } from "@/lib/rbac";
import { profileUpdateSchema } from "@/lib/validators/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireAuth();
    await connectDB();

    const user = await User.findById(session.user.id).lean();
    if (!user) throw new AppError("User not found", 404);

    return ok(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const parsed = profileUpdateSchema.parse(body);

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      session.user.id,
      { $set: parsed },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) throw new AppError("User not found", 404);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
