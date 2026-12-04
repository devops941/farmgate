import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { BulkPurchaseRequest } from "@/models/BulkPurchaseRequest";
import { Quotation } from "@/models/Quotation";
import { requireAuth, requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const createBulkSchema = z.object({
  categoryId: z.string().min(1),
  title: z.string().trim().min(3).max(200),
  requiredQuantity: z.coerce.number().int().min(1),
  sellingUnit: z.string().trim().min(1),
  targetPricePerUnit: z.coerce.number().positive(),
  requiredByDate: z.coerce.date(),
  preferredDistrict: z.string().trim().min(2),
  description: z.string().max(1000).optional(),
});

const submitQuoteSchema = z.object({
  bulkRequestId: z.string().min(1),
  offeredPricePerUnit: z.coerce.number().positive(),
  offeredQuantity: z.coerce.number().int().min(1),
  notes: z.string().max(500).optional(),
});

export async function GET() {
  try {
    const session = await requireAuth();
    await connectDB();

    const filter =
      session.user.role === "buyer" ? { buyerId: session.user.id } : { status: "open" };

    const bulkRequests = await BulkPurchaseRequest.find(filter)
      .populate("categoryId", "name")
      .populate("buyerId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const quotes = await Quotation.find(
      session.user.role === "farmer" ? { farmerId: session.user.id } : {}
    )
      .populate("farmerId", "name farmName")
      .lean();

    return ok({ bulkRequests, quotes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json();

    await connectDB();

    if (session.user.role === "farmer") {
      const parsed = submitQuoteSchema.parse(body);
      const bulkReq = await BulkPurchaseRequest.findById(parsed.bulkRequestId);
      if (!bulkReq || bulkReq.status !== "open") {
        throw new AppError("Open bulk request not found", 404);
      }

      const quote = await Quotation.create({
        bulkRequestId: bulkReq._id,
        farmerId: session.user.id,
        buyerId: bulkReq.buyerId,
        offeredQuantity: parsed.offeredQuantity,
        offeredPricePerUnit: parsed.offeredPricePerUnit,
        totalQuotedPrice: parsed.offeredQuantity * parsed.offeredPricePerUnit,
        notes: parsed.notes,
        status: "submitted",
        expiresAt: new Date(Date.now() + 7 * 86400000),
      });

      return ok(quote, 201);
    }

    await requireRole(["buyer"]);
    const parsed = createBulkSchema.parse(body);
    const created = await BulkPurchaseRequest.create({
      buyerId: session.user.id,
      ...parsed,
      status: "open",
    });

    return ok(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const { quotationId, action } = z
      .object({
        quotationId: z.string().min(1),
        action: z.enum(["accept", "reject"]),
      })
      .parse(await req.json());

    await connectDB();
    const quote = await Quotation.findOne({
      _id: quotationId,
      buyerId: session.user.id,
    });
    if (!quote) throw new AppError("Quotation not found", 404);

    quote.status = action === "accept" ? "accepted" : "rejected";
    await quote.save();

    if (action === "accept") {
      await BulkPurchaseRequest.findByIdAndUpdate(quote.bulkRequestId, {
        $set: { status: "awarded" },
      });
    }

    return ok(quote);
  } catch (error) {
    return handleApiError(error);
  }
}
