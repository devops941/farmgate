import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Dispute } from "@/models/Dispute";
import { Order } from "@/models/Order";
import { requireAuth } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const createDisputeSchema = z.object({
  orderId: z.string().min(1),
  reason: z.enum(["quality_issue", "quantity_mismatch", "pickup_issue", "payment_issue", "other"]),
  description: z.string().trim().min(5).max(1500),
});

export async function GET() {
  try {
    const session = await requireAuth();
    await connectDB();

    const filter =
      session.user.role === "admin"
        ? {}
        : { $or: [{ raisedBy: session.user.id }, { againstUserId: session.user.id }] };

    const disputes = await Dispute.find(filter)
      .populate("orderId", "orderNumber totalAmount status")
      .populate("raisedBy", "name role")
      .sort({ createdAt: -1 })
      .lean();

    return ok(disputes);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const parsed = createDisputeSchema.parse(await req.json());

    await connectDB();
    const order = await Order.findById(parsed.orderId);
    if (!order) throw new AppError("Order not found", 404);

    const againstUserId =
      order.buyerId.toString() === session.user.id ? order.farmerId : order.buyerId;

    const dispute = await Dispute.create({
      disputeNumber: `DSP-${Date.now().toString().slice(-6)}`,
      orderId: order._id,
      raisedBy: session.user.id,
      raisedByRole: session.user.role,
      againstUserId,
      reason: parsed.reason,
      description: parsed.description,
      status: "open",
    });

    return ok(dispute, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
