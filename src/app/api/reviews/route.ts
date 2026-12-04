import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { Review } from "@/models/Review";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const reviewSchema = z.object({
  orderId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000),
});

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const listingId = searchParams.get("listingId");
    const farmerId = searchParams.get("farmerId");

    const filter: Record<string, unknown> = { isVisible: true };
    if (listingId) filter.listingId = listingId;
    if (farmerId) filter.farmerId = farmerId;

    const reviews = await Review.find(filter)
      .populate("buyerId", "name")
      .sort({ createdAt: -1 })
      .lean();

    return ok(reviews);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const parsed = reviewSchema.parse(await req.json());

    await connectDB();
    const order = await Order.findOne({
      _id: parsed.orderId,
      buyerId: session.user.id,
      status: { $in: ["collected", "completed"] },
    });
    if (!order) {
      throw new AppError("Reviews are only allowed for completed/collected orders", 400);
    }

    const existing = await Review.findOne({
      orderId: order._id,
      buyerId: session.user.id,
    });
    if (existing) {
      throw new AppError("You have already reviewed this order", 409);
    }

    const review = await Review.create({
      orderId: order._id,
      listingId: order.listingId,
      farmerId: order.farmerId,
      buyerId: session.user.id,
      overallRating: parsed.rating,
      comment: parsed.comment,
      isVerifiedPurchase: true,
    });

    return ok(review, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
