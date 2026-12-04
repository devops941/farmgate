import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { ProduceListing } from "@/models/ProduceListing";
import { FlaggedListing, FLAG_REASONS } from "@/models/FlaggedListing";
import { requireAuth } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const flagSchema = z.object({
  reason: z.enum(FLAG_REASONS),
  details: z.string().trim().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = flagSchema.parse(body);

    await connectDB();
    const listing = await ProduceListing.findById(id);
    if (!listing) throw new AppError("Listing not found", 404);

    const flag = await FlaggedListing.create({
      listingId: listing._id,
      reportedBy: session.user.id,
      reason: parsed.reason,
      details: parsed.details,
      resolutionStatus: "open",
    });

    return ok(flag, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
