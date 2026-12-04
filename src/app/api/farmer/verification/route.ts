import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ok, fail, handleApiError } from "@/lib/api-response";
import { Farm } from "@/models/Farm";
import { FarmerProfile } from "@/models/FarmerProfile";
import { VerificationRequest } from "@/models/VerificationRequest";
import { NextRequest } from "next/server";
import mongoose from "mongoose";

// GET /api/farmer/verification — returns farmer's verification status and latest request
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return fail("Unauthorized", 401);
    if (session.user.role !== "farmer") return fail("Forbidden", 403);

    await connectDB();
    const farmerId = new mongoose.Types.ObjectId(session.user.id);

    const [profile, latestRequest] = await Promise.all([
      FarmerProfile.findOne({ userId: farmerId }).lean<{ verificationStatus?: string } | null>(),
      VerificationRequest.findOne({ farmerId }).sort({ createdAt: -1 }).lean(),
    ]);

    return ok({
      verificationStatus: profile?.verificationStatus ?? "not_submitted",
      request: latestRequest ?? null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/farmer/verification — submits a verification request for the farmer's farm
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return fail("Unauthorized", 401);
    if (session.user.role !== "farmer") return fail("Forbidden", 403);

    await connectDB();
    const farmerId = new mongoose.Types.ObjectId(session.user.id);

    const farm = await Farm.findOne({ farmerId });
    if (!farm) {
      return fail("Create your farm profile before submitting for verification.", 400);
    }

    const existingPending = await VerificationRequest.findOne({
      farmerId,
      status: { $in: ["pending", "under_review"] },
    });
    if (existingPending) {
      return fail("A verification request is already under review.", 409);
    }

    const body = await req.json().catch(() => ({}));
    const farmerNotes = typeof body.farmerNotes === "string" ? body.farmerNotes.trim() : "";

    const submittedDocuments = [
      ...(farm.photos ?? []).slice(0, 5).map((url: string) => ({
        docType: "farm_photo" as const,
        docUrl: url,
        uploadedAt: new Date(),
      })),
      ...(farm.certifications ?? [])
        .filter((c: { documentUrl?: string }) => Boolean(c.documentUrl))
        .map((c: { documentUrl: string }) => ({
          docType: "certificate" as const,
          docUrl: c.documentUrl,
          uploadedAt: new Date(),
        })),
    ];

    const request = await VerificationRequest.create({
      farmerId,
      farmId: farm._id,
      status: "pending",
      submittedDocuments,
      farmerNotes,
      statusHistory: [
        {
          status: "pending",
          changedBy: farmerId,
          changedByRole: "farmer",
          note: farmerNotes || "Submitted farm profile for verification",
          changedAt: new Date(),
        },
      ],
    });

    await FarmerProfile.findOneAndUpdate(
      { userId: farmerId },
      { $set: { verificationStatus: "pending" } },
      { upsert: true, new: true }
    );

    return ok({ request, verificationStatus: "pending" }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
