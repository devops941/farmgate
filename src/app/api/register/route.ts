import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { registerSchema } from "@/lib/validators/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.parse(body);

    await connectDB();
    const existing = await User.findOne({ email: parsed.email });
    if (existing) {
      throw new AppError("An account with this email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const user = await User.create({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      role: parsed.role,
      phone: parsed.phone,
      farmName: parsed.role === "farmer" ? parsed.farmName : undefined,
      location: parsed.location ?? {},
      accountStatus: "active",
    });

    return ok(
      {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
