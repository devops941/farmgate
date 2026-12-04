import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { ProduceListing } from "@/models/ProduceListing";
import { requireAuth } from "@/lib/rbac";
import {
  canTransitionOrderStatus,
  isEligibleForStockRestoration,
} from "@/lib/order-state";
import { updateOrderStatusSchema } from "@/lib/validators/order";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateOrderStatusSchema.parse(body);

    await connectDB();
    const dbSession = await mongoose.startSession();
    let updatedOrder;

    try {
      await dbSession.withTransaction(async () => {
        const order = await Order.findById(id).session(dbSession);
        if (!order) throw new AppError("Order not found", 404);

        const isOwnerFarmer =
          session.user.role === "farmer" &&
          order.farmerId.toString() === session.user.id;
        const isOwnerBuyer =
          session.user.role === "buyer" &&
          order.buyerId.toString() === session.user.id;
        const isAdmin = session.user.role === "admin";

        if (!isOwnerFarmer && !isOwnerBuyer && !isAdmin) {
          throw new AppError("Forbidden: you cannot update this order", 403);
        }

        if (!canTransitionOrderStatus(order.status, parsed.status, session.user.role)) {
          throw new AppError(
            `Invalid status transition from '${order.status}' to '${parsed.status}' for role '${session.user.role}'`,
            400
          );
        }

        if (
          parsed.status === "cancelled" &&
          isEligibleForStockRestoration(order.status, order.stockRestored)
        ) {
          const listing = await ProduceListing.findByIdAndUpdate(
            order.listingId,
            { $inc: { availableQuantity: order.quantity } },
            { new: true, session: dbSession }
          );
          if (listing && listing.status === "sold_out" && listing.availableQuantity > 0) {
            listing.status = "active";
            await listing.save({ session: dbSession });
          }
          order.stockRestored = true;
        }

        order.status = parsed.status;
        order.statusHistory.push({
          status: parsed.status,
          note:
            parsed.note ||
            `Order marked as ${parsed.status} by ${session.user.role}.`,
          changedBy: new mongoose.Types.ObjectId(session.user.id),
          changedByRole: session.user.role,
          changedAt: new Date(),
        });

        await order.save({ session: dbSession });
        updatedOrder = order;
      });
    } finally {
      await dbSession.endSession();
    }

    return ok(updatedOrder);
  } catch (error) {
    return handleApiError(error);
  }
}
