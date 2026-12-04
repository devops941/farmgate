import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { ProduceListing } from "@/models/ProduceListing";
import { Order } from "@/models/Order";
import { requireRole } from "@/lib/rbac";
import { updateListingSchema } from "@/lib/validators/listing";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await connectDB();

    const listing = await ProduceListing.findById(id)
      .populate("categoryId", "name slug")
      .populate("farmerId", "name farmName phone location")
      .lean();

    if (!listing) throw new AppError("Listing not found", 404);
    return ok(listing);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["farmer", "admin"]);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateListingSchema.parse(body);

    await connectDB();
    const listing = await ProduceListing.findById(id);
    if (!listing) throw new AppError("Listing not found", 404);

    // Farmers can only edit their own listings; admins can edit any
    if (
      session.user.role === "farmer" &&
      listing.farmerId.toString() !== session.user.id
    ) {
      throw new AppError("Forbidden: you do not own this listing", 403);
    }

    // Flagged listings cannot be edited by farmer directly
    if (
      listing.status === "flagged_hidden" &&
      session.user.role === "farmer"
    ) {
      throw new AppError("Flagged listings must be reviewed by an administrator", 403);
    }

    // Archived listings cannot be re-opened without admin
    if (
      listing.status === "archived" &&
      parsed.status &&
      parsed.status !== "archived" &&
      session.user.role === "farmer"
    ) {
      throw new AppError("Archived listings cannot be restored by farmer; contact support", 403);
    }

    // Apply all allowed field updates
    const {
      title,
      description,
      askingPrice,
      availableQuantity,
      status,
      pickupLocation,
      harvestDate,
      availabilityEndDate,
      minimumOrderQuantity,
      qualityGrade,
      farmingMethod,
      cropVariety,
      categoryId,
      sellingUnit,
    } = parsed;

    if (title !== undefined) listing.title = title;
    if (description !== undefined) listing.description = description;
    if (askingPrice !== undefined) listing.askingPrice = askingPrice;
    if (availableQuantity !== undefined) listing.availableQuantity = availableQuantity;
    if (pickupLocation !== undefined) listing.pickupLocation = pickupLocation;
    if (harvestDate !== undefined) listing.harvestDate = harvestDate;
    if (availabilityEndDate !== undefined) listing.availabilityEndDate = availabilityEndDate;
    if (minimumOrderQuantity !== undefined) listing.minimumOrderQuantity = minimumOrderQuantity;
    if (qualityGrade !== undefined) listing.qualityGrade = qualityGrade;
    if (farmingMethod !== undefined) listing.farmingMethod = farmingMethod;
    if (cropVariety !== undefined) listing.cropVariety = cropVariety;
    if (categoryId !== undefined) listing.categoryId = categoryId as unknown as typeof listing.categoryId;
    if (sellingUnit !== undefined) listing.sellingUnit = sellingUnit;

    // Status transitions
    if (status !== undefined) {
      listing.status = status as typeof listing.status;
    } else {
      // Auto-manage sold_out from quantity changes
      if (
        listing.availableQuantity === 0 &&
        listing.status === "active"
      ) {
        listing.status = "sold_out";
      } else if (
        listing.availableQuantity > 0 &&
        listing.status === "sold_out"
      ) {
        listing.status = "active";
      }
    }

    await listing.save();
    const updated = await ProduceListing.findById(listing._id)
      .populate("categoryId", "name slug")
      .lean();
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["farmer"]);
    const { id } = await context.params;

    await connectDB();
    const listing = await ProduceListing.findById(id);
    if (!listing) throw new AppError("Listing not found", 404);
    if (listing.farmerId.toString() !== session.user.id) {
      throw new AppError("Forbidden: you do not own this listing", 403);
    }

    const activeOrders = await Order.countDocuments({
      listingId: id,
      status: { $in: ["confirmed", "ready"] },
    });
    if (activeOrders > 0) {
      throw new AppError("Cannot delete a listing with active orders; pause it instead", 409);
    }

    await listing.deleteOne();
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
