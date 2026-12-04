import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { ProduceListing } from "@/models/ProduceListing";
import { BuyerRequest } from "@/models/BuyerRequest";
import { Order } from "@/models/Order";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return fail("Unauthorized", 401);
  }
  if (session.user.role !== "farmer") {
    return fail("Forbidden: farmer access only", 403);
  }

  await connectDB();

  const userId = new mongoose.Types.ObjectId(session.user.id);

  // Run all queries in parallel
  const [
    activeListings,
    pendingRequests,
    confirmedOrders,
    completedOrders,
    revenueAgg,
    lowStockListings,
    monthlyRevenueAgg,
    monthlyOrdersAgg,
    orderStatusAgg,
    categoryRevenueAgg,
    recentOrderDocs,
  ] = await Promise.all([
    ProduceListing.countDocuments({ farmerId: userId, status: "active" }),

    BuyerRequest.countDocuments({ farmerId: userId, status: "pending" }),

    Order.countDocuments({ farmerId: userId, status: { $in: ["confirmed", "preparing", "ready"] } }),

    Order.countDocuments({ farmerId: userId, status: { $in: ["collected", "completed"] } }),

    // Total revenue from collected/completed orders
    Order.aggregate([
      { $match: { farmerId: userId, status: { $in: ["collected", "completed"] } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]),

    // Low stock: availableQuantity < 20% of initialQuantity and status=active
    ProduceListing.find(
      {
        farmerId: userId,
        status: "active",
        $expr: { $lt: ["$availableQuantity", { $multiply: ["$initialQuantity", 0.2] }] },
      },
      { title: 1, availableQuantity: 1, initialQuantity: 1, sellingUnit: 1 }
    ).limit(10).lean(),

    // Monthly revenue for last 6 months
    Order.aggregate([
      {
        $match: {
          farmerId: userId,
          status: { $in: ["collected", "completed"] },
          createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 5, 1)) },
        },
      },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),

    // Monthly total orders for last 6 months (for line chart)
    Order.aggregate([
      {
        $match: {
          farmerId: userId,
          createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 5, 1)) },
        },
      },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),

    // Order status breakdown for pie chart
    Order.aggregate([
      { $match: { farmerId: userId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),

    // Revenue by listing category (top 6) for bar chart
    Order.aggregate([
      { $match: { farmerId: userId, status: { $in: ["collected", "completed"] } } },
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
          _id: { $ifNull: ["$category.name", "Other"] },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 6 },
    ]),

    // Recent 5 orders
    Order.find({ farmerId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("listingId", "title")
      .populate("buyerId", "name phone")
      .lean(),
  ]);

  const totalRevenue = revenueAgg[0]?.total ?? 0;
  const lowStockCount = lowStockListings.length;

  // Build monthly revenue + orders array with month labels for last 6 months
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const now = new Date();
  const monthlyRevenue: { month: string; revenue: number; orders: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const foundRev = monthlyRevenueAgg.find(
      (m: { _id: { year: number; month: number }; revenue: number }) =>
        m._id.year === year && m._id.month === month
    );
    const foundOrd = monthlyOrdersAgg.find(
      (m: { _id: { year: number; month: number }; orders: number }) =>
        m._id.year === year && m._id.month === month
    );
    monthlyRevenue.push({
      month: `${monthNames[month - 1]}${year !== now.getFullYear() ? ` ${year}` : ""}`,
      revenue: foundRev?.revenue ?? 0,
      orders: foundOrd?.orders ?? 0,
    });
  }

  // Order status breakdown for pie chart
  const STATUS_LABELS: Record<string, string> = {
    confirmed: "Confirmed",
    preparing: "Preparing",
    ready: "Ready",
    collected: "Collected",
    completed: "Completed",
    cancelled: "Cancelled",
    cancelled_by_buyer: "Cancelled by Buyer",
  };
  const orderStatusBreakdown = (orderStatusAgg as { _id: string; count: number }[]).map((s) => ({
    status: STATUS_LABELS[s._id] ?? s._id,
    count: s.count,
  }));

  // Category revenue breakdown
  const categoryRevenue = (categoryRevenueAgg as { _id: string; revenue: number; orders: number }[]).map((c) => ({
    category: c._id,
    revenue: c.revenue,
    orders: c.orders,
  }));

  // Format recent orders for the response
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recentOrders = (recentOrderDocs as any[]).map((o) => ({
    _id: o._id.toString(),
    orderNumber: o.orderNumber,
    quantity: o.quantity,
    sellingUnit: o.sellingUnit,
    totalAmount: o.totalAmount,
    status: o.status,
    createdAt: o.createdAt,
    listingTitle: (o.listingId as { title?: string } | null)?.title ?? "—",
    buyerName: (o.buyerId as { name?: string } | null)?.name ?? "—",
  }));

  return ok({
    activeListings,
    pendingRequests,
    confirmedOrders,
    completedOrders,
    totalRevenue,
    lowStockCount,
    lowStockListings: lowStockListings.map((l: {
      _id: mongoose.Types.ObjectId;
      title: string;
      availableQuantity: number;
      initialQuantity: number;
      sellingUnit: string;
    }) => ({
      _id: l._id.toString(),
      title: l.title,
      availableQuantity: l.availableQuantity,
      initialQuantity: l.initialQuantity,
      sellingUnit: l.sellingUnit,
    })),
    monthlyRevenue,
    orderStatusBreakdown,
    categoryRevenue,
    recentOrders,
  });
}
