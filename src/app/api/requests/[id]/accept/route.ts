import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB, runInTransaction } from "@/lib/db";
import { BuyerRequest } from "@/models/BuyerRequest";
import { ProduceListing } from "@/models/ProduceListing";
import { Order } from "@/models/Order";
import { requireRole } from "@/lib/rbac";
import { acceptRequestSchema } from "@/lib/validators/order";
import { AppError, handleApiError, ok } from "@/lib/api-response";

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `FGC-${datePart}-${randPart}`;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["farmer"]);
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = acceptRequestSchema.parse(body);

    await connectDB();

    const createdOrder = await runInTransaction(async (dbSession) => {
      const reqQuery = BuyerRequest.findOne({
        _id: id,
        farmerId: session.user.id,
        status: "pending",
      });
      if (dbSession) reqQuery.session(dbSession);
      const reqDoc = await reqQuery;

      if (!reqDoc) {
        throw new AppError("Pending buyer request not found", 404);
      }

      // Atomic conditional stock decrement prevents simultaneous overselling
      const updatedListing = await ProduceListing.findOneAndUpdate(
        {
          _id: reqDoc.listingId,
          status: "active",
          availableQuantity: { $gte: reqDoc.requestedQuantity },
        },
        {
          $inc: { availableQuantity: -reqDoc.requestedQuantity },
        },
        { new: true, ...(dbSession ? { session: dbSession } : {}) }
      );

      if (!updatedListing) {
        throw new AppError(
          "Insufficient available stock or listing is no longer active",
          409
        );
      }

      if (updatedListing.availableQuantity === 0) {
        updatedListing.status = "sold_out";
        await updatedListing.save(dbSession ? { session: dbSession } : undefined);
      }

      reqDoc.status = "accepted";
      await reqDoc.save(dbSession ? { session: dbSession } : undefined);

      const locationLabel = `${updatedListing.pickupLocation.town}, ${updatedListing.pickupLocation.district}`;
      const [order] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            requestId: reqDoc._id,
            listingId: updatedListing._id,
            buyerId: reqDoc.buyerId,
            farmerId: reqDoc.farmerId,
            quantity: reqDoc.requestedQuantity,
            sellingUnit: updatedListing.sellingUnit,
            unitPrice: reqDoc.unitPriceSnapshot,
            totalAmount: reqDoc.quotedTotal,
            pickupDetails: {
              location: locationLabel,
              scheduledSlot:
                parsed.scheduledSlot ||
                reqDoc.preferredPickupWindow ||
                "To be scheduled",
              instructions:
                parsed.instructions ||
                updatedListing.pickupLocation.instructions ||
                "",
            },
            status: "confirmed",
            stockRestored: false,
            statusHistory: [
              {
                status: "confirmed",
                note: "Farmer accepted request and reserved stock atomically.",
                changedBy: new mongoose.Types.ObjectId(session.user.id),
                changedByRole: "farmer",
                changedAt: new Date(),
              },
            ],
          },
        ],
        dbSession ? { session: dbSession } : undefined
      );

      return order;
    });

    return ok(createdOrder, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
