import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { PickupSlot } from "@/models/PickupSlot";
import { requireAuth, requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const createSlotSchema = z.object({
  slotDate: z.coerce.date(),
  startTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, "HH:MM required"),
  endTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, "HH:MM required"),
  location: z.string().trim().min(2).max(300),
  district: z.string().trim().min(2).max(100),
  instructions: z.string().trim().max(500).optional(),
  maxCapacity: z.coerce.number().int().min(1).max(200),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    await connectDB();

    const { searchParams } = new URL(req.url);
    const farmerId =
      session.user.role === "farmer"
        ? session.user.id
        : searchParams.get("farmerId") || undefined;

    const filter: Record<string, unknown> = farmerId ? { farmerId } : { isActive: true };
    const slots = await PickupSlot.find(filter).sort({ slotDate: 1, startTime: 1 }).lean();

    return ok(slots);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const parsed = createSlotSchema.parse(body);

    await connectDB();
    const slot = await PickupSlot.create({
      farmerId: session.user.id,
      ...parsed,
    });

    return ok(slot, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const { slotId, isActive } = z
      .object({ slotId: z.string().min(1), isActive: z.boolean() })
      .parse(body);

    await connectDB();
    const updated = await PickupSlot.findOneAndUpdate(
      { _id: slotId, farmerId: session.user.id },
      { $set: { isActive } },
      { new: true }
    );
    if (!updated) throw new AppError("Pickup slot not found", 404);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
