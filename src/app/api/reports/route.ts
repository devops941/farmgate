import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { ProduceListing } from "@/models/ProduceListing";
import { FlaggedListing } from "@/models/FlaggedListing";
import { requireAuth } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireAuth();
    await connectDB();

    const userId = new mongoose.Types.ObjectId(session.user.id);
    const orderMatch: Record<string, unknown> = {};
    const listingMatch: Record<string, unknown> = { status: "active" };

    if (session.user.role === "farmer") {
      orderMatch.farmerId = userId;
      listingMatch.farmerId = userId;
    } else if (session.user.role === "buyer") {
      orderMatch.buyerId = userId;
    }

    const [ordersByStatus, salesTimeline, stockSummary, openFlagsCount] =
      await Promise.all([
        Order.aggregate([
          { $match: orderMatch },
          {
            $group: {
              _id: "$status",
              count: { $sum: 1 },
              totalAmount: { $sum: "$totalAmount" },
              totalQuantity: { $sum: "$quantity" },
            },
          },
        ]),
        Order.aggregate([
          { $match: { ...orderMatch, status: { $in: ["collected", "completed"] } } },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              revenue: { $sum: "$totalAmount" },
              orders: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $limit: 30 },
        ]),
        session.user.role === "buyer"
          ? Promise.resolve([])
          : ProduceListing.aggregate([
              { $match: listingMatch },
              {
                $group: {
                  _id: "$sellingUnit",
                  activeListings: { $sum: 1 },
                  remainingStock: { $sum: "$availableQuantity" },
                },
              },
            ]),
        session.user.role === "admin"
          ? FlaggedListing.countDocuments({ resolutionStatus: "open" })
          : Promise.resolve(0),
      ]);

    const fulfilledRows = ordersByStatus.filter(
      (s) => s._id === "collected" || s._id === "completed"
    );
    const fulfilledOrders = fulfilledRows.reduce((acc, s) => acc + s.count, 0);
    const fulfilledRevenue = fulfilledRows.reduce((acc, s) => acc + s.totalAmount, 0);
    const totalOrders = ordersByStatus.reduce((acc, s) => acc + s.count, 0);

    return ok({
      summary: {
        totalOrders,
        fulfilledOrders,
        fulfilledRevenue,
        openFlagsCount,
      },
      ordersByStatus,
      salesTimeline,
      stockSummary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
