import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { FarmerFollower } from "@/models/FarmerFollower";
import { requireRole } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireRole(["buyer"]);
    await connectDB();

    const follows = await FarmerFollower.find({ buyerId: session.user.id })
      .populate("farmerId", "name farmName location")
      .lean();

    return ok(follows);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const { farmerId } = z.object({ farmerId: z.string().min(1) }).parse(await req.json());

    await connectDB();
    const existing = await FarmerFollower.findOne({
      buyerId: session.user.id,
      farmerId,
    });

    if (existing) {
      await existing.deleteOne();
      return ok({ following: false });
    }

    await FarmerFollower.create({
      buyerId: session.user.id,
      farmerId,
    });

    return ok({ following: true }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
