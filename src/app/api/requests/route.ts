import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { BuyerRequest } from "@/models/BuyerRequest";
import { ProduceListing } from "@/models/ProduceListing";
import { requireAuth, requireRole } from "@/lib/rbac";
import { createRequestSchema } from "@/lib/validators/order";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireAuth();
    await connectDB();

    const filter: Record<string, unknown> = {};
    if (session.user.role === "buyer") {
      filter.buyerId = session.user.id;
    } else if (session.user.role === "farmer") {
      filter.farmerId = session.user.id;
    }

    const requests = await BuyerRequest.find(filter)
      .populate("listingId", "title cropVariety sellingUnit askingPrice availableQuantity status pickupLocation")
      .populate("buyerId", "name email phone location")
      .populate("farmerId", "name farmName phone location")
      .sort({ createdAt: -1 })
      .lean();

    return ok(requests);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const body = await req.json();
    const parsed = createRequestSchema.parse(body);

    await connectDB();
    const listing = await ProduceListing.findById(parsed.listingId);
    if (!listing || listing.status !== "active") {
      throw new AppError("Active produce listing not found", 404);
    }
    if (listing.farmerId.toString() === session.user.id) {
      throw new AppError("You cannot request your own listing", 400);
    }
    if (parsed.requestedQuantity > listing.availableQuantity) {
      throw new AppError(
        `Requested quantity (${parsed.requestedQuantity}) exceeds available stock (${listing.availableQuantity})`,
        409
      );
    }

    const unitPriceSnapshot = listing.askingPrice;
    const quotedTotal = Number((parsed.requestedQuantity * unitPriceSnapshot).toFixed(2));

    const buyerRequest = await BuyerRequest.create({
      listingId: listing._id,
      buyerId: session.user.id,
      farmerId: listing.farmerId,
      requestedQuantity: parsed.requestedQuantity,
      unitPriceSnapshot,
      quotedTotal,
      preferredPickupWindow: parsed.preferredPickupWindow,
      buyerNotes: parsed.buyerNotes,
      status: "pending",
    });

    return ok(buyerRequest, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
