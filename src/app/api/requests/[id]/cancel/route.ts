import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { BuyerRequest } from "@/models/BuyerRequest";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["buyer"]);
    const { id } = await context.params;

    await connectDB();
    const updated = await BuyerRequest.findOneAndUpdate(
      { _id: id, buyerId: session.user.id, status: "pending" },
      { $set: { status: "cancelled_by_buyer" } },
      { new: true }
    );

    if (!updated) {
      throw new AppError("Pending buyer request not found", 404);
    }

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
