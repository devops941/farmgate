import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { BulkPurchaseRequest } from "@/models/BulkPurchaseRequest";
import { Quotation } from "@/models/Quotation";
import "@/models/Category";
import "@/models/User";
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
      session.user.role === "buyer"
        ? { buyerId: session.user.id }
        : { status: { $in: ["open", "receiving_quotes"] } };

    const bulkRequests = await BulkPurchaseRequest.find(filter)
      .populate("categoryId", "name")
      .populate("buyerId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const quotes = await Quotation.find(
      session.user.role === "farmer"
        ? { farmerId: session.user.id }
        : session.user.role === "buyer"
          ? { buyerId: session.user.id }
          : {}
    )
      .populate("farmerId", "name farmName phone")
      .sort({ createdAt: -1 })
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
      if (!bulkReq || (bulkReq.status !== "open" && bulkReq.status !== "receiving_quotes")) {
        throw new AppError("Open bulk request not found", 404);
      }

      const quote = await Quotation.create({
        bulkRequestId: bulkReq._id,
        farmerId: session.user.id,
        buyerId: bulkReq.buyerId,
        quotedQuantity: parsed.offeredQuantity,
        quotedUnit: bulkReq.requiredUnit,
        unitPrice: parsed.offeredPricePerUnit,
        totalPrice: parsed.offeredQuantity * parsed.offeredPricePerUnit,
        validUntil: new Date(Date.now() + 7 * 86400000),
        additionalNotes: parsed.notes,
        status: "sent",
      });

      await BulkPurchaseRequest.findByIdAndUpdate(bulkReq._id, {
        $inc: { receivedQuotations: 1 },
        $set: { status: "receiving_quotes" },
      });

      return ok(quote, 201);
    }

    await requireRole(["buyer"]);
    const parsed = createBulkSchema.parse(body);
    const expiresAt = new Date(
      Math.max(parsed.requiredByDate.getTime(), Date.now() + 7 * 86400000)
    );
    const created = await BulkPurchaseRequest.create({
      buyerId: session.user.id,
      categoryId: parsed.categoryId,
      productDescription: parsed.title,
      requiredQuantity: parsed.requiredQuantity,
      requiredUnit: parsed.sellingUnit,
      requiredByDate: parsed.requiredByDate,
      targetPricePerUnit: parsed.targetPricePerUnit,
      district: parsed.preferredDistrict,
      location: parsed.preferredDistrict,
      additionalRequirements: parsed.description,
      expiresAt,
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
        $set: { status: "completed", selectedQuotationId: quote._id },
      });
    }

    return ok(quote);
  } catch (error) {
    return handleApiError(error);
  }
}
