import { NextRequest } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Wishlist } from "@/models/Wishlist";
import "@/models/ProduceListing";
import "@/models/User";
import { requireRole } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

const wishlistSchema = z.object({
  listingId: z.string().min(1),
});

export async function GET() {
  try {
    const session = await requireRole(["buyer"]);
    await connectDB();

    const doc = await Wishlist.findOne({ buyerId: session.user.id })
      .populate({
        path: "items.listingId",
        populate: { path: "farmerId", select: "name farmName" },
      })
      .lean();

    const items = (doc as unknown as { items?: unknown[] } | null)?.items ?? [];
    return ok(items);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const { listingId } = wishlistSchema.parse(await req.json());

    await connectDB();
    const lid = new mongoose.Types.ObjectId(listingId);
    let doc = await Wishlist.findOne({ buyerId: session.user.id });

    if (!doc) {
      doc = await Wishlist.create({
        buyerId: session.user.id,
        items: [
          {
            listingId: lid,
            addedAt: new Date(),
            notifyOnRestock: true,
            notifyOnPriceChange: true,
          },
        ],
      });
    } else if (
      !doc.items.some(
        (i: { listingId: mongoose.Types.ObjectId }) => i.listingId.toString() === listingId
      )
    ) {
      doc.items.push({
        listingId: lid,
        addedAt: new Date(),
        notifyOnRestock: true,
        notifyOnPriceChange: true,
      });
      await doc.save();
    }

    return ok(doc.items, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const { searchParams } = new URL(req.url);
    const listingId = searchParams.get("listingId");
    if (!listingId) return ok([]);

    await connectDB();
    const doc = await Wishlist.findOneAndUpdate(
      { buyerId: session.user.id },
      { $pull: { items: { listingId: new mongoose.Types.ObjectId(listingId) } } },
      { new: true }
    );

    const items = (doc as unknown as { items?: unknown[] } | null)?.items ?? [];
    return ok(items);
  } catch (error) {
    return handleApiError(error);
  }
}
