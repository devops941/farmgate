import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { FarmerFollower } from "@/models/FarmerFollower";
import { ProduceListing } from "@/models/ProduceListing";
import { requireRole } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

/**
 * Smart Produce Recommendations based on buyer purchase history, followed farmers,
 * current availability, and recent harvest dates (no external AI required).
 */
export async function GET() {
  try {
    const session = await requireRole(["buyer"]);
    await connectDB();

    const [pastOrders, follows] = await Promise.all([
      Order.find({ buyerId: session.user.id })
        .populate("listingId", "categoryId")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      FarmerFollower.find({ buyerId: session.user.id }).lean(),
    ]);

    const preferredCategories = pastOrders
      .map((o) => (o.listingId as unknown as { categoryId?: unknown })?.categoryId)
      .filter(Boolean);
    const followedFarmerIds = follows.map((f) => f.farmerId);

    const recommendations = await ProduceListing.find({
      status: "active",
      availableQuantity: { $gt: 0 },
      ...(preferredCategories.length > 0 || followedFarmerIds.length > 0
        ? {
            $or: [
              ...(preferredCategories.length > 0
                ? [{ categoryId: { $in: preferredCategories } }]
                : []),
              ...(followedFarmerIds.length > 0
                ? [{ farmerId: { $in: followedFarmerIds } }]
                : []),
            ],
          }
        : {}),
    })
      .populate("categoryId", "name")
      .populate("farmerId", "name farmName")
      .sort({ harvestDate: -1 })
      .limit(6)
      .lean();

    return ok({
      recommendations,
      reason:
        preferredCategories.length > 0 || followedFarmerIds.length > 0
          ? "Matched to your past categories, followed farmers, and recent harvest dates."
          : "Showing recently harvested available produce across local farms.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
