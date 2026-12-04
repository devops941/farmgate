import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { BuyerRequest } from "@/models/BuyerRequest";
import { requireRole } from "@/lib/rbac";
import { rejectRequestSchema } from "@/lib/validators/order";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["farmer"]);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = rejectRequestSchema.parse(body);

    await connectDB();
    const updated = await BuyerRequest.findOneAndUpdate(
      { _id: id, farmerId: session.user.id, status: "pending" },
      { $set: { status: "rejected", rejectionReason: parsed.rejectionReason } },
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
