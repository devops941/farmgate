import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { InventoryBatch } from "@/models/InventoryBatch";
import { StockMovement } from "@/models/StockMovement";
import { ProduceListing } from "@/models/ProduceListing";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const createBatchSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.coerce.number().int().min(1),
  batchSource: z.enum(["harvest", "purchase", "adjustment"]).default("harvest"),
  harvestDate: z.coerce.date().optional(),
  expiryDate: z.coerce.date().optional(),
  notes: z.string().max(500).optional(),
});

const adjustStockSchema = z.object({
  batchId: z.string().min(1),
  adjustmentType: z.enum(["adjustment_in", "damaged", "wastage", "adjustment_out"]),
  quantity: z.coerce.number().int().min(1),
  reason: z.string().trim().min(3).max(300),
});

export async function GET() {
  try {
    const session = await requireRole(["farmer"]);
    await connectDB();

    const [batches, movements, lowStockListings, liveStock] = await Promise.all([
      InventoryBatch.find({ farmerId: session.user.id })
        .populate("listingId", "title sellingUnit status")
        .sort({ createdAt: -1 })
        .lean(),
      StockMovement.find({ farmerId: session.user.id })
        .populate("listingId", "title sellingUnit")
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
      ProduceListing.find({
        farmerId: session.user.id,
        status: "active",
        availableQuantity: { $lte: 15 },
      })
        .select("title availableQuantity sellingUnit")
        .lean(),
      ProduceListing.find({ farmerId: session.user.id })
        .select("title variety pricePerUnit sellingUnit initialQuantity availableQuantity reservedQuantity status harvestDate updatedAt")
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    return ok({ batches, movements, lowStockListings, liveStock });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const parsed = createBatchSchema.parse(body);

    await connectDB();
    const listing = await ProduceListing.findOne({
      _id: parsed.listingId,
      farmerId: session.user.id,
    });
    if (!listing) throw new AppError("Produce listing not found", 404);

    const prevQty = listing.availableQuantity;
    listing.availableQuantity += parsed.quantity;
    if (listing.status === "sold_out" && listing.availableQuantity > 0) {
      listing.status = "active";
    }
    await listing.save();

    const batch = await InventoryBatch.create({
      farmerId: session.user.id,
      listingId: listing._id,
      batchNumber: `BTH-${Date.now().toString().slice(-6)}`,
      batchSource: parsed.batchSource,
      totalQuantity: parsed.quantity,
      availableQuantity: parsed.quantity,
      sellingUnit: listing.sellingUnit,
      harvestDate: parsed.harvestDate ?? listing.harvestDate,
      expiryDate: parsed.expiryDate,
      notes: parsed.notes,
    });

    await StockMovement.create({
      farmerId: session.user.id,
      listingId: listing._id,
      batchId: batch._id,
      movementType: "harvest_in",
      quantity: parsed.quantity,
      previousQuantity: prevQty,
      newQuantity: listing.availableQuantity,
      reason: "Added new inventory batch",
      referenceType: "manual",
      performedBy: session.user.id,
      performedByRole: "farmer",
    });

    return ok(batch, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const parsed = adjustStockSchema.parse(body);

    await connectDB();
    const batch = await InventoryBatch.findOne({
      _id: parsed.batchId,
      farmerId: session.user.id,
    });
    if (!batch) throw new AppError("Inventory batch not found", 404);

    const isOut = parsed.adjustmentType !== "adjustment_in";
    if (isOut && batch.availableQuantity < parsed.quantity) {
      throw new AppError("Insufficient batch stock for adjustment", 409);
    }

    const prevBatchQty = batch.availableQuantity;
    batch.availableQuantity += isOut ? -parsed.quantity : parsed.quantity;
    if (parsed.adjustmentType === "damaged") batch.damagedQuantity += parsed.quantity;
    if (parsed.adjustmentType === "wastage") batch.wastageQuantity += parsed.quantity;
    await batch.save();

    const listing = await ProduceListing.findById(batch.listingId);
    if (listing) {
      listing.availableQuantity = Math.max(
        0,
        listing.availableQuantity + (isOut ? -parsed.quantity : parsed.quantity)
      );
      if (listing.availableQuantity === 0 && listing.status === "active") {
        listing.status = "sold_out";
      }
      await listing.save();
    }

    await StockMovement.create({
      farmerId: session.user.id,
      listingId: batch.listingId,
      batchId: batch._id,
      movementType: parsed.adjustmentType,
      quantity: parsed.quantity,
      previousQuantity: prevBatchQty,
      newQuantity: batch.availableQuantity,
      reason: parsed.reason,
      referenceType: "manual",
      performedBy: session.user.id,
      performedByRole: "farmer",
    });

    return ok(batch);
  } catch (error) {
    return handleApiError(error);
  }
}
