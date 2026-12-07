import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { ProduceListing } from "@/models/ProduceListing";
import "@/models/Category";
import "@/models/User";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const patchAdminListingSchema = z.object({
  listingId: z.string().min(1),
  status: z.enum(["active", "paused", "flagged_hidden"]),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    const status = searchParams.get("status")?.trim();

    const filter: Record<string, unknown> = {};
    if (status && status !== "all") filter.status = status;
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { cropVariety: { $regex: q, $options: "i" } },
        { "pickupLocation.district": { $regex: q, $options: "i" } },
      ];
    }

    const listings = await ProduceListing.find(filter)
      .populate("categoryId", "name")
      .populate("farmerId", "name farmName email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return ok(listings);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireRole(["admin"]);
    const body = await req.json();
    const parsed = patchAdminListingSchema.parse(body);

    await connectDB();
    const updated = await ProduceListing.findByIdAndUpdate(
      parsed.listingId,
      { $set: { status: parsed.status } },
      { new: true }
    ).lean();

    if (!updated) throw new AppError("Listing not found", 404);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
