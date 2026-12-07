import { NextRequest } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Cart } from "@/models/Cart";
import { ProduceListing } from "@/models/ProduceListing";
import "@/models/User";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const cartItemSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.coerce.number().int().min(1),
});

export async function GET() {
  try {
    const session = await requireRole(["buyer"]);
    await connectDB();

    const cart = await Cart.findOne({ buyerId: session.user.id })
      .populate({
        path: "items.listingId",
        populate: { path: "farmerId", select: "name farmName" },
      })
      .lean();

    const items = (cart as unknown as { items?: unknown[] } | null)?.items ?? [];
    return ok(items);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const parsed = cartItemSchema.parse(await req.json());

    await connectDB();
    const listing = await ProduceListing.findById(parsed.listingId);
    if (!listing || listing.status !== "active") {
      throw new AppError("Active produce listing not found", 404);
    }
    if (parsed.quantity > listing.availableQuantity) {
      throw new AppError("Requested quantity exceeds available stock", 409);
    }

    let cart = await Cart.findOne({ buyerId: session.user.id });
    if (!cart) {
      cart = await Cart.create({
        buyerId: session.user.id,
        items: [
          {
            listingId: listing._id,
            farmerId: listing.farmerId,
            quantity: parsed.quantity,
            sellingUnit: listing.sellingUnit,
            priceAtAdd: listing.askingPrice,
            addedAt: new Date(),
          },
        ],
        totalItems: parsed.quantity,
        lastUpdated: new Date(),
      });
    } else {
      const idx = cart.items.findIndex(
        (i: { listingId: mongoose.Types.ObjectId }) =>
          i.listingId.toString() === parsed.listingId
      );
      if (idx >= 0) {
        cart.items[idx].quantity = parsed.quantity;
        cart.items[idx].sellingUnit = listing.sellingUnit;
        cart.items[idx].priceAtAdd = listing.askingPrice;
      } else {
        cart.items.push({
          listingId: listing._id,
          farmerId: listing.farmerId,
          quantity: parsed.quantity,
          sellingUnit: listing.sellingUnit,
          priceAtAdd: listing.askingPrice,
          addedAt: new Date(),
        });
      }
      cart.totalItems = cart.items.reduce(
        (sum: number, item: { quantity: number }) => sum + item.quantity,
        0
      );
      cart.lastUpdated = new Date();
      await cart.save();
    }

    return ok(cart.items, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const { searchParams } = new URL(req.url);
    const listingId = searchParams.get("listingId");

    await connectDB();
    if (!listingId) {
      await Cart.findOneAndUpdate({ buyerId: session.user.id }, { $set: { items: [] } });
      return ok([]);
    }

    const cart = await Cart.findOneAndUpdate(
      { buyerId: session.user.id },
      { $pull: { items: { listingId: new mongoose.Types.ObjectId(listingId) } } },
      { new: true }
    );
    return ok(cart?.items ?? []);
  } catch (error) {
    return handleApiError(error);
  }
}
