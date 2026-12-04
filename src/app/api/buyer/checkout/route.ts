import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Cart } from "@/models/Cart";
import { ProduceListing } from "@/models/ProduceListing";
import { BuyerRequest } from "@/models/BuyerRequest";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const checkoutSchema = z.object({
  preferredPickupWindow: z.string().max(160).optional(),
  buyerNotes: z.string().max(500).optional(),
});

/**
 * Splits multi-farmer cart items into independent farmer-specific BuyerRequests.
 * Pending requests do NOT reserve stock until farmer confirmation.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const body = await req.json().catch(() => ({}));
    const parsed = checkoutSchema.parse(body);

    await connectDB();
    const cart = await Cart.findOne({ buyerId: session.user.id });
    if (!cart || cart.items.length === 0) {
      throw new AppError("Your cart is empty", 400);
    }

    const createdRequests = [];
    for (const item of cart.items) {
      const listing = await ProduceListing.findById(item.listingId);
      if (!listing || listing.status !== "active") {
        throw new AppError(`Listing ${item.listingId.toString()} is no longer active`, 409);
      }
      if (item.quantity > listing.availableQuantity) {
        throw new AppError(
          `Insufficient stock for ${listing.title} (available: ${listing.availableQuantity})`,
          409
        );
      }

      const reqDoc = await BuyerRequest.create({
        listingId: listing._id,
        buyerId: session.user.id,
        farmerId: listing.farmerId,
        requestedQuantity: item.quantity,
        unitPriceSnapshot: listing.askingPrice,
        quotedTotal: Number((item.quantity * listing.askingPrice).toFixed(2)),
        preferredPickupWindow: parsed.preferredPickupWindow,
        buyerNotes: parsed.buyerNotes,
        status: "pending",
      });
      createdRequests.push(reqDoc);
    }

    cart.items = [];
    await cart.save();

    return ok(
      {
        message: "Cart split into farmer-specific purchase requests. Stock is reserved upon farmer confirmation.",
        requests: createdRequests,
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
