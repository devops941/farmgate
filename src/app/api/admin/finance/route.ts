import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { PaymentRecord } from "@/models/PaymentRecord";
import { Order } from "@/models/Order";
import "@/models/User";
import { requireRole } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { generateSimplePdfReport } from "@/lib/pdf";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const verifyPaymentSchema = z.object({
  paymentId: z.string().min(1),
  status: z.enum(["verified", "rejected", "refunded"]),
  notes: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format");

    const [payments, completedOrders] = await Promise.all([
      PaymentRecord.find()
        .populate("orderId", "orderNumber totalAmount status")
        .populate("buyerId", "name email")
        .populate("farmerId", "name farmName")
        .sort({ createdAt: -1 })
        .lean(),
      Order.find({ status: { $in: ["collected", "completed"] } }).lean(),
    ]);

    const grossMarketplaceSales = completedOrders.reduce((s, o) => s + o.totalAmount, 0);
    const verifiedTotal = payments
      .filter((p) => p.paymentStatus === "verified")
      .reduce((s, p) => s + p.amount, 0);

    if (format === "pdf") {
      const pdfBytes = generateSimplePdfReport(
        "FarmGate Connect - Financial Summary",
        `Gross Marketplace Sales (not platform profit): INR ${grossMarketplaceSales.toFixed(2)}`,
        ["Order #", "Method", "Status", "Amount (INR)"],
        payments.map((p) => ({
          col1: (p.orderId as unknown as { orderNumber?: string })?.orderNumber ?? "N/A",
          col2: p.paymentMethod,
          col3: p.paymentStatus,
          col4: p.amount.toFixed(2),
        }))
      );

      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="farmgate-admin-finance.pdf"',
        },
      });
    }

    return ok({
      summary: {
        grossMarketplaceSales,
        verifiedTotal,
        pendingPaymentsCount: payments.filter((p) => p.paymentStatus === "submitted").length,
      },
      payments,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["admin"]);
    const parsed = verifyPaymentSchema.parse(await req.json());

    await connectDB();
    const payment = await PaymentRecord.findByIdAndUpdate(
      parsed.paymentId,
      {
        $set: {
          paymentStatus: parsed.status,
          verifiedBy: new mongoose.Types.ObjectId(session.user.id),
          verifiedAt: new Date(),
          notes: parsed.notes,
        },
      },
      { new: true }
    );
    if (!payment) throw new AppError("Payment record not found", 404);

    await recordAuditLog({
      actorId: session.user.id,
      actorRole: "admin",
      action: `payment_${parsed.status}`,
      entityType: "PaymentRecord",
      entityId: payment._id.toString(),
      description: `Marked payment ${payment._id.toString()} as ${parsed.status}`,
    });

    return ok(payment);
  } catch (error) {
    return handleApiError(error);
  }
}
