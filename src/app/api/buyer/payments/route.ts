import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { PaymentRecord } from "@/models/PaymentRecord";
import { requireAuth, requireRole } from "@/lib/rbac";
import { generateSimplePdfReport } from "@/lib/pdf";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const submitPaymentSchema = z.object({
  orderId: z.string().min(1),
  paymentMethod: z.enum(["cash_on_pickup", "upi", "bank_transfer", "upi_manual", "other"]),
  referenceNumber: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(400).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    await connectDB();

    const { searchParams } = new URL(req.url);
    const receiptOrderId = searchParams.get("receiptOrderId");

    if (receiptOrderId) {
      const rawPayment = await PaymentRecord.findOne({ orderId: receiptOrderId })
        .populate("orderId", "orderNumber totalAmount quantity sellingUnit")
        .lean();
      const payment = rawPayment as unknown as {
        paymentStatus?: string;
        status?: string;
        paymentMethod: string;
        referenceNumber?: string;
        amount: number;
        orderId: {
          orderNumber: string;
          totalAmount: number;
          quantity: number;
          sellingUnit: string;
        };
      } | null;
      const pStatus = payment?.paymentStatus ?? payment?.status;
      if (!payment || (pStatus !== "verified" && pStatus !== "confirmed")) {
        throw new AppError("Receipt available only for verified payments", 404);
      }

      const orderInfo = payment.orderId;

      const pdfBytes = generateSimplePdfReport(
        "FarmGate Connect - Verified Payment Receipt",
        `Order: ${orderInfo.orderNumber} | Method: ${payment.paymentMethod} | Ref: ${payment.referenceNumber || "N/A"}`,
        ["Order #", "Quantity", "Payment Status", "Amount (INR)"],
        [
          {
            col1: orderInfo.orderNumber,
            col2: `${orderInfo.quantity} ${orderInfo.sellingUnit}`,
            col3: pStatus,
            col4: payment.amount.toFixed(2),
          },
        ]
      );

      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="receipt-${orderInfo.orderNumber}.pdf"`,
        },
      });
    }

    const filter: Record<string, unknown> = {};
    if (session.user.role === "buyer") filter.buyerId = session.user.id;
    if (session.user.role === "farmer") filter.farmerId = session.user.id;

    const payments = await PaymentRecord.find(filter)
      .populate("orderId", "orderNumber totalAmount status")
      .sort({ createdAt: -1 })
      .lean();

    return ok(payments);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["buyer"]);
    const parsed = submitPaymentSchema.parse(await req.json());

    await connectDB();
    const order = await Order.findOne({
      _id: parsed.orderId,
      buyerId: session.user.id,
    });
    if (!order) throw new AppError("Order not found", 404);
    if (order.status === "cancelled") {
      throw new AppError("Cannot record payment for a cancelled order", 400);
    }

    const normalizedMethod =
      parsed.paymentMethod === "upi_manual" ? "upi" : parsed.paymentMethod;

    const existing = await PaymentRecord.findOne({ orderId: order._id });
    if (
      existing &&
      (existing.paymentStatus === "submitted" || existing.paymentStatus === "verified")
    ) {
      throw new AppError(
        `Payment already ${existing.paymentStatus} for order ${order.orderNumber}`,
        409
      );
    }

    const record = existing
      ? await PaymentRecord.findByIdAndUpdate(
          existing._id,
          {
            $set: {
              paymentMethod: normalizedMethod,
              referenceNumber: parsed.referenceNumber,
              notes: parsed.notes,
              paymentStatus: "submitted",
              submittedAt: new Date(),
            },
          },
          { new: true }
        )
      : await PaymentRecord.create({
          orderId: order._id,
          buyerId: session.user.id,
          farmerId: order.farmerId,
          amount: order.totalAmount,
          paymentMethod: normalizedMethod,
          referenceNumber: parsed.referenceNumber,
          notes: parsed.notes,
          paymentStatus: "submitted",
          submittedAt: new Date(),
        });

    return ok(record, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
