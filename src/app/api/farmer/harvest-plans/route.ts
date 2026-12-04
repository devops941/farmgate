import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { HarvestPlan } from "@/models/HarvestPlan";
import { InventoryBatch } from "@/models/InventoryBatch";
import { ProduceListing } from "@/models/ProduceListing";
import { StockMovement } from "@/models/StockMovement";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const createPlanSchema = z.object({
  cropName: z.string().trim().min(2).max(150),
  cropVariety: z.string().trim().max(100).optional(),
  listingId: z.string().optional(),
  plannedHarvestDate: z.coerce.date(),
  estimatedQuantity: z.coerce.number().int().min(1),
  sellingUnit: z.string().trim().min(1),
  fieldLocation: z.string().trim().max(200).optional(),
});

const patchPlanSchema = z.object({
  planId: z.string().min(1),
  action: z.enum(["complete", "delay", "convert_to_inventory"]),
  actualQuantity: z.coerce.number().int().min(1).optional(),
  plannedHarvestDate: z.coerce.date().optional(),
  delayReason: z.string().max(300).optional(),
  listingId: z.string().optional(),
});

export async function GET() {
  try {
    const session = await requireRole(["farmer"]);
    await connectDB();

    const plans = await HarvestPlan.find({ farmerId: session.user.id })
      .populate("listingId", "title sellingUnit")
      .sort({ plannedHarvestDate: 1 })
      .lean();

    return ok(plans);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const parsed = createPlanSchema.parse(body);

    await connectDB();
    const plan = await HarvestPlan.create({
      farmerId: session.user.id,
      cropName: parsed.cropName,
      cropVariety: parsed.cropVariety,
      listingId: parsed.listingId || undefined,
      plannedHarvestDate: parsed.plannedHarvestDate,
      estimatedQuantity: parsed.estimatedQuantity,
      sellingUnit: parsed.sellingUnit,
      fieldLocation: parsed.fieldLocation,
      status: "planned",
    });

    return ok(plan, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const parsed = patchPlanSchema.parse(body);

    await connectDB();
    const plan = await HarvestPlan.findOne({
      _id: parsed.planId,
      farmerId: session.user.id,
    });
    if (!plan) throw new AppError("Harvest plan not found", 404);

    if (parsed.action === "delay") {
      plan.status = "delayed";
      if (parsed.plannedHarvestDate) plan.plannedHarvestDate = parsed.plannedHarvestDate;
      plan.delayReason = parsed.delayReason || "Weather / field delay";
      await plan.save();
      return ok(plan);
    }

    if (parsed.action === "complete") {
      plan.status = "harvested";
      plan.actualHarvestDate = new Date();
      plan.actualQuantity = parsed.actualQuantity ?? plan.estimatedQuantity;
      await plan.save();
      return ok(plan);
    }

    // convert_to_inventory
    if (plan.status !== "harvested") {
      throw new AppError("Complete harvest before converting to inventory", 400);
    }
    if (plan.hasBeenConvertedToInventory) {
      throw new AppError("Harvest plan already converted to inventory", 409);
    }

    const targetListingId = parsed.listingId || plan.listingId?.toString();
    if (!targetListingId) {
      throw new AppError("Select a produce listing to receive this harvest batch", 400);
    }

    const listing = await ProduceListing.findOne({
      _id: targetListingId,
      farmerId: session.user.id,
    });
    if (!listing) throw new AppError("Target produce listing not found", 404);

    const qty = plan.actualQuantity ?? plan.estimatedQuantity;
    const prevQty = listing.availableQuantity;
    listing.availableQuantity += qty;
    if (listing.status === "sold_out") listing.status = "active";
    await listing.save();

    const batch = await InventoryBatch.create({
      farmerId: session.user.id,
      listingId: listing._id,
      harvestPlanId: plan._id,
      batchNumber: `HRV-${Date.now().toString().slice(-6)}`,
      batchSource: "harvest",
      totalQuantity: qty,
      availableQuantity: qty,
      sellingUnit: listing.sellingUnit,
      harvestDate: plan.actualHarvestDate ?? new Date(),
    });

    await StockMovement.create({
      farmerId: session.user.id,
      listingId: listing._id,
      batchId: batch._id,
      movementType: "harvest_in",
      quantity: qty,
      previousQuantity: prevQty,
      newQuantity: listing.availableQuantity,
      reason: `Converted harvest plan: ${plan.cropName}`,
      referenceType: "harvest",
      referenceId: plan._id,
      performedBy: session.user.id,
      performedByRole: "farmer",
    });

    plan.hasBeenConvertedToInventory = true;
    plan.convertedBatchId = batch._id;
    plan.listingId = listing._id;
    await plan.save();

    return ok({ plan, batch });
  } catch (error) {
    return handleApiError(error);
  }
}
