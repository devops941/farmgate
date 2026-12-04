import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { requireRole } from "@/lib/rbac";
import { updatePickupSchema } from "@/lib/validators/order";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["farmer"]);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updatePickupSchema.parse(body);

    await connectDB();
    const order = await Order.findOne({ _id: id, farmerId: session.user.id });
    if (!order) throw new AppError("Order not found", 404);

    if (order.status === "collected" || order.status === "cancelled") {
      throw new AppError("Cannot update pickup details on a closed order", 400);
    }

    order.pickupDetails.scheduledSlot = parsed.scheduledSlot;
    if (parsed.instructions !== undefined) {
      order.pickupDetails.instructions = parsed.instructions;
    }

    order.statusHistory.push({
      status: order.status,
      note: `Pickup slot updated: ${parsed.scheduledSlot}`,
      changedBy: new mongoose.Types.ObjectId(session.user.id),
      changedByRole: "farmer",
      changedAt: new Date(),
    });

    await order.save();
    return ok(order);
  } catch (error) {
    return handleApiError(error);
  }
}
