import { NextRequest } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { VerificationRequest } from "@/models/VerificationRequest";
import { FarmerProfile } from "@/models/FarmerProfile";
import "@/models/User";
import "@/models/Farm";
import { requireRole } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const reviewVerificationSchema = z.object({
  verificationId: z.string().min(1),
  action: z.enum(["approve", "reject", "request_info", "revoke"]),
  reviewNotes: z.string().max(500).optional(),
  rejectionReason: z.string().max(500).optional(),
});

export async function GET() {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const requests = await VerificationRequest.find()
      .populate("farmerId", "name email phone location")
      .populate("farmId", "farmName district state")
      .sort({ createdAt: -1 })
      .lean();

    return ok(requests);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["admin"]);
    const parsed = reviewVerificationSchema.parse(await req.json());

    await connectDB();
    const doc = await VerificationRequest.findById(parsed.verificationId);
    if (!doc) throw new AppError("Verification request not found", 404);

    const statusMap = {
      approve: "approved",
      reject: "rejected",
      request_info: "info_requested",
      revoke: "rejected",
    } as const;

    doc.status = statusMap[parsed.action];
    doc.reviewedBy = new mongoose.Types.ObjectId(session.user.id);
    doc.reviewedAt = new Date();
    if (parsed.reviewNotes) doc.adminNotes = parsed.reviewNotes;
    if (parsed.action === "reject" || parsed.action === "revoke") {
      doc.rejectionReason = parsed.rejectionReason || "Did not meet verification criteria";
    }
    await doc.save();

    await FarmerProfile.findOneAndUpdate(
      { userId: doc.farmerId },
      {
        $set: {
          verificationStatus:
            parsed.action === "approve"
              ? "approved"
              : parsed.action === "revoke"
                ? "revoked"
                : parsed.action === "reject"
                  ? "rejected"
                  : "pending",
        },
      }
    );

    await recordAuditLog({
      actorId: session.user.id,
      actorRole: "admin",
      action: `verification_${parsed.action}`,
      entityType: "VerificationRequest",
      entityId: doc._id.toString(),
      description: `Administrator ${parsed.action} verification for farmer ${doc.farmerId.toString()}`,
    });

    return ok(doc);
  } catch (error) {
    return handleApiError(error);
  }
}
