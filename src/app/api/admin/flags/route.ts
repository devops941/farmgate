import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { FlaggedListing } from "@/models/FlaggedListing";
import { ProduceListing } from "@/models/ProduceListing";
import { User } from "@/models/User";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const resolveFlagSchema = z.object({
  flagId: z.string().min(1),
  resolutionStatus: z.enum(["dismissed", "listing_hidden", "account_flagged"]),
  reviewNote: z.string().trim().max(400).optional(),
});

export async function GET() {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const flags = await FlaggedListing.find()
      .populate("listingId", "title cropVariety status farmerId")
      .populate("reportedBy", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    return ok(flags);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["admin"]);
    const body = await req.json();
    const parsed = resolveFlagSchema.parse(body);

    await connectDB();
    const flag = await FlaggedListing.findById(parsed.flagId);
    if (!flag) throw new AppError("Flag record not found", 404);

    flag.resolutionStatus = parsed.resolutionStatus;
    flag.reviewedBy = session.user.id as unknown as typeof flag.reviewedBy;
    flag.reviewNote = parsed.reviewNote;
    await flag.save();

    if (parsed.resolutionStatus === "listing_hidden") {
      await ProduceListing.findByIdAndUpdate(flag.listingId, {
        $set: { status: "flagged_hidden" },
      });
    } else if (parsed.resolutionStatus === "account_flagged") {
      const listing = await ProduceListing.findById(flag.listingId);
      if (listing) {
        listing.status = "flagged_hidden";
        await listing.save();
        await User.findByIdAndUpdate(listing.farmerId, {
          $set: { accountStatus: "pending_review" },
        });
      }
    }

    return ok(flag);
  } catch (error) {
    return handleApiError(error);
  }
}
