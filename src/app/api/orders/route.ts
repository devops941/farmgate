import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import "@/models/ProduceListing";
import "@/models/User";
import { requireAuth } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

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

    const orders = await Order.find(filter)
      .populate("listingId", "title cropVariety sellingUnit pickupLocation")
      .populate("buyerId", "name email phone location")
      .populate("farmerId", "name farmName phone location")
      .sort({ createdAt: -1 })
      .lean();

    return ok(orders);
  } catch (error) {
    return handleApiError(error);
  }
}
