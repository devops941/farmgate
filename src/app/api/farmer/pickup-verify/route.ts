import { NextRequest } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import QRCode from "qrcode";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { PickupBooking } from "@/models/PickupBooking";
import { requireRole } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const generateSchema = z.object({
  orderId: z.string().min(1),
});

const verifySchema = z.object({
  orderId: z.string().min(1),
  verificationCode: z.string().trim().min(4),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();

    await connectDB();

    if ("verificationCode" in body) {
      const parsed = verifySchema.parse(body);
      const booking = await PickupBooking.findOne({
        orderId: parsed.orderId,
        farmerId: session.user.id,
      });
      if (!booking) throw new AppError("Pickup booking not found", 404);
      if (booking.codeUsedAt || booking.status === "collected") {
        throw new AppError("Pickup code has already been redeemed", 409);
      }
      if (booking.verificationCode !== parsed.verificationCode) {
        throw new AppError("Invalid pickup verification code", 400);
      }

      booking.codeUsedAt = new Date();
      booking.status = "collected";
      booking.collectedAt = new Date();
      booking.verifiedBy = new mongoose.Types.ObjectId(session.user.id);
      await booking.save();

      await Order.findByIdAndUpdate(parsed.orderId, {
        $set: { status: "collected" },
        $push: {
          statusHistory: {
            status: "collected",
            note: "Pickup verified via one-time OTP/QR code.",
            changedBy: new mongoose.Types.ObjectId(session.user.id),
            changedByRole: "farmer",
            changedAt: new Date(),
          },
        },
      });

      return ok({ verified: true, booking });
    }

    const parsed = generateSchema.parse(body);
    const order = await Order.findOne({ _id: parsed.orderId, farmerId: session.user.id });
    if (!order) throw new AppError("Order not found", 404);

    const code = String(crypto.randomInt(100000, 999999));
    const qrPayload = JSON.stringify({ orderId: order._id.toString(), code });
    const qrCodeData = await QRCode.toDataURL(qrPayload);

    const booking = await PickupBooking.findOneAndUpdate(
      { orderId: order._id },
      {
        orderId: order._id,
        buyerId: order.buyerId,
        farmerId: order.farmerId,
        slotId: order._id,
        pickupReference: `PKP-${order.orderNumber}`,
        verificationCode: code,
        qrCodeData,
        status: "scheduled",
        codeExpiresAt: new Date(Date.now() + 7 * 86400000),
      },
      { upsert: true, new: true }
    );

    return ok(booking, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
