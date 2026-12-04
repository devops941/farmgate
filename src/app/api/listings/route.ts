import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { ProduceListing } from "@/models/ProduceListing";
import { Category } from "@/models/Category";
import { requireRole } from "@/lib/rbac";
import { createListingSchema } from "@/lib/validators/listing";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);

    const q = searchParams.get("q")?.trim();
    const categoryId = searchParams.get("categoryId")?.trim();
    const district = searchParams.get("district")?.trim();
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const farmerId = searchParams.get("farmerId")?.trim();
    const includeInactive = searchParams.get("includeInactive") === "true";
    const sort = searchParams.get("sort") ?? "newest";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 12)));

    const filter: Record<string, unknown> = {};

    if (farmerId) {
      filter.farmerId = farmerId;
      if (!includeInactive) {
        filter.status = "active";
        filter.availableQuantity = { $gt: 0 };
      }
    } else {
      filter.status = "active";
      filter.availableQuantity = { $gt: 0 };
    }

    if (categoryId) filter.categoryId = categoryId;
    if (district) filter["pickupLocation.district"] = { $regex: district, $options: "i" };

    if (minPrice || maxPrice) {
      const priceFilter: Record<string, number> = {};
      if (minPrice && !Number.isNaN(Number(minPrice))) priceFilter.$gte = Number(minPrice);
      if (maxPrice && !Number.isNaN(Number(maxPrice))) priceFilter.$lte = Number(maxPrice);
      if (Object.keys(priceFilter).length > 0) filter.askingPrice = priceFilter;
    }

    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { cropVariety: { $regex: q, $options: "i" } },
        { "pickupLocation.town": { $regex: q, $options: "i" } },
      ];
    }

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      price_asc: { askingPrice: 1 },
      price_desc: { askingPrice: -1 },
      harvest_soon: { harvestDate: 1 },
    };

    const [items, total] = await Promise.all([
      ProduceListing.find(filter)
        .populate("categoryId", "name slug")
        .populate("farmerId", "name farmName phone location")
        .sort(sortMap[sort] ?? sortMap.newest)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ProduceListing.countDocuments(filter),
    ]);

    return ok({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const parsed = createListingSchema.parse(body);

    await connectDB();
    const category = await Category.findOne({ _id: parsed.categoryId, isActive: true });
    if (!category) throw new AppError("Active category not found", 404);

    const listing = await ProduceListing.create({
      ...parsed,
      farmerId: session.user.id,
      availableQuantity: parsed.initialQuantity,
      status: "active",
    });

    return ok(listing, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
