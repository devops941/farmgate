import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { BuyerRequest } from "@/models/BuyerRequest";
import { Cart } from "@/models/Cart";
import { Wishlist } from "@/models/Wishlist";
import { FarmerFollower } from "@/models/FarmerFollower";
import { Notification } from "@/models/Notification";
import { requireRole } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireRole(["buyer"]);
    await connectDB();

    const buyerId = new mongoose.Types.ObjectId(session.user.id);

    const [
      totalOrders,
      activeOrders,
      completedOrders,
      pendingRequests,
      spendingAgg,
      monthlySpending,
      categoryBreakdown,
      upcomingPickupsRaw,
      recentCompletedRaw,
      cartDoc,
      wishlistDoc,
      followsRaw,
      notificationsRaw,
    ] = await Promise.all([
      Order.countDocuments({ buyerId }),
      Order.countDocuments({
        buyerId,
        status: { $in: ["confirmed", "preparing", "ready"] },
      }),
      Order.countDocuments({
        buyerId,
        status: { $in: ["collected", "completed"] },
      }),
      BuyerRequest.countDocuments({ buyerId, status: "pending" }),
      Order.aggregate([
        {
          $match: {
            buyerId,
            status: { $in: ["collected", "completed"] },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
          },
        },
      ]),
      Order.aggregate([
        {
          $match: {
            buyerId,
            status: { $in: ["collected", "completed"] },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            spending: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 6 },
      ]),
      Order.aggregate([
        { $match: { buyerId } },
        {
          $lookup: {
            from: "producelistings",
            localField: "listingId",
            foreignField: "_id",
            as: "listing",
          },
        },
        { $unwind: { path: "$listing", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "categories",
            localField: "listing.categoryId",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ["$category.name", "Produce"] },
            orders: { $sum: 1 },
            spending: { $sum: "$totalAmount" },
          },
        },
        { $sort: { orders: -1 } },
        { $limit: 6 },
      ]),
      Order.find({
        buyerId,
        status: { $in: ["confirmed", "preparing", "ready"] },
      })
        .populate("listingId", "title sellingUnit")
        .populate("farmerId", "name farmName")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Order.find({
        buyerId,
        status: { $in: ["collected", "completed"] },
      })
        .populate("listingId", "title askingPrice availableQuantity sellingUnit status")
        .populate("farmerId", "name farmName")
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
      Cart.findOne({ buyerId }).lean(),
      Wishlist.findOne({ buyerId }).lean(),
      FarmerFollower.find({ buyerId })
        .populate("farmerId", "name farmName location")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Notification.find({ userId: buyerId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const totalSpending = spendingAgg[0]?.total ?? 0;
    const cartItemsCount =
      (cartDoc as unknown as { items?: unknown[] } | null)?.items?.length ?? 0;
    const wishlistCount =
      (wishlistDoc as unknown as { items?: unknown[] } | null)?.items?.length ?? 0;

    const upcomingPickups = upcomingPickupsRaw.map((o) => ({
      _id: o._id,
      orderNumber: o.orderNumber,
      status: o.status,
      quantity: o.quantity,
      sellingUnit: o.sellingUnit,
      totalAmount: o.totalAmount,
      pickupDetails: o.pickupDetails,
      listingTitle:
        (o.listingId as unknown as { title?: string } | null)?.title ?? "Produce",
      farmerName:
        (o.farmerId as unknown as { farmName?: string; name?: string } | null)
          ?.farmName ??
        (o.farmerId as unknown as { name?: string } | null)?.name ??
        "Farmer",
    }));

    const quickReorderItems = recentCompletedRaw
      .filter((o) => {
        const listing = o.listingId as unknown as {
          status?: string;
          availableQuantity?: number;
        } | null;
        return listing && listing.status === "active" && (listing.availableQuantity ?? 0) > 0;
      })
      .map((o) => {
        const listing = o.listingId as unknown as {
          _id: unknown;
          title: string;
          askingPrice: number;
          availableQuantity: number;
          sellingUnit: string;
        };
        return {
          orderId: o._id,
          listingId: listing._id,
          title: listing.title,
          lastQuantity: o.quantity,
          currentPrice: listing.askingPrice,
          availableQuantity: listing.availableQuantity,
          sellingUnit: listing.sellingUnit,
          farmerName:
            (o.farmerId as unknown as { farmName?: string; name?: string } | null)
              ?.farmName ?? "Farmer",
        };
      });

    const favouriteFarmers = followsRaw.map((f) => {
      const farmer = f.farmerId as unknown as {
        _id?: unknown;
        name?: string;
        farmName?: string;
        location?: { district?: string; town?: string };
      } | null;
      return {
        _id: f._id,
        farmerId: farmer?._id,
        name: farmer?.farmName || farmer?.name || "Farmer",
        district: farmer?.location?.district || "",
        town: farmer?.location?.town || "",
      };
    });

    return ok({
      kpis: {
        totalOrders,
        activeOrders,
        completedOrders,
        pendingRequests,
        totalSpending,
        cartItemsCount,
        wishlistCount,
        followedFarmersCount: followsRaw.length,
      },
      monthlySpending: monthlySpending.map((m) => ({
        month: m._id,
        spending: m.spending,
        orders: m.orders,
      })),
      categoryBreakdown: categoryBreakdown.map((c) => ({
        category: c._id,
        orders: c.orders,
        spending: c.spending,
      })),
      upcomingPickups,
      quickReorderItems,
      favouriteFarmers,
      recentNotifications: notificationsRaw,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
