import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ok, fail, handleApiError } from "@/lib/api-response";
import { Farm } from "@/models/Farm";
import { FarmerProfile } from "@/models/FarmerProfile";
import { VerificationRequest } from "@/models/VerificationRequest";
import { User } from "@/models/User";
import { NextRequest } from "next/server";
import mongoose from "mongoose";

// GET /api/farmer/farm — returns the farmer's primary farm profile & verification status
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return fail("Unauthorized", 401);
    if (session.user.role !== "farmer") return fail("Forbidden", 403);

    await connectDB();
    const farmerId = new mongoose.Types.ObjectId(session.user.id);

    const [farm, profile, latestRequest, user] = await Promise.all([
      Farm.findOne({ farmerId }).populate("cropCategories", "name").lean(),
      FarmerProfile.findOne({ userId: farmerId }).lean<{ verificationStatus?: string } | null>(),
      VerificationRequest.findOne({ farmerId }).sort({ createdAt: -1 }).lean(),
      User.findById(farmerId)
        .select("farmName location")
        .lean<{ farmName?: string; location?: { district?: string; town?: string; address?: string } } | null>(),
    ]);

    return ok({
      farm: farm ?? null,
      verificationStatus: profile?.verificationStatus ?? "not_submitted",
      verificationRequest: latestRequest ?? null,
      accountDefaults: {
        farmName: user?.farmName ?? "",
        district: user?.location?.district ?? "",
        fullAddress: [user?.location?.town, user?.location?.address].filter(Boolean).join(", "),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/farmer/farm — creates a new farm profile
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return fail("Unauthorized", 401);
    if (session.user.role !== "farmer") return fail("Forbidden", 403);

    await connectDB();
    const farmerId = new mongoose.Types.ObjectId(session.user.id);

    // Prevent duplicate farms
    const existing = await Farm.findOne({ farmerId });
    if (existing) {
      return fail("Farm profile already exists. Use PATCH to update.", 409);
    }

    const body = await req.json();

    // Validate required fields
    const { farmName, district, farmingMethods } = body;

    if (!farmName || typeof farmName !== "string" || farmName.trim().length < 2) {
      return fail("Farm name is required (minimum 2 characters)", 422);
    }
    if (!district || typeof district !== "string" || district.trim().length === 0) {
      return fail("District is required", 422);
    }
    if (
      !Array.isArray(farmingMethods) ||
      farmingMethods.length === 0
    ) {
      return fail("At least one farming method is required", 422);
    }

    const validMethods = ["organic", "conventional", "integrated", "natural", "biodynamic"];
    const invalidMethod = farmingMethods.find((m: string) => !validMethods.includes(m));
    if (invalidMethod) {
      return fail(`Invalid farming method: ${invalidMethod}`, 422);
    }

    const farm = await Farm.create({
      farmerId,
      farmName: farmName.trim(),
      description: body.description?.trim() ?? "",
      district: district.trim(),
      state: body.state?.trim() ?? "Tamil Nadu",
      postalCode: body.postalCode?.trim() ?? undefined,
      fullAddress: body.fullAddress?.trim() ?? "",
      farmSize: body.farmSize ? Number(body.farmSize) : 0,
      farmSizeUnit: body.farmSizeUnit ?? "acres",
      farmingMethods,
      photos: Array.isArray(body.photos) ? body.photos.filter(Boolean) : [],
      certifications: Array.isArray(body.certifications) ? body.certifications : [],
      isPrimary: true,
    });

    await User.findByIdAndUpdate(farmerId, {
      $set: {
        farmName: farm.farmName,
        "location.district": farm.district,
      },
    });

    return ok({ farm }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

// PATCH /api/farmer/farm — updates existing farm profile
export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return fail("Unauthorized", 401);
    if (session.user.role !== "farmer") return fail("Forbidden", 403);

    await connectDB();
    const farmerId = new mongoose.Types.ObjectId(session.user.id);

    const farm = await Farm.findOne({ farmerId });
    if (!farm) {
      return fail("No farm profile found. Create one first.", 404);
    }

    const body = await req.json();

    // Validate fields that are present
    if (body.farmName !== undefined) {
      if (typeof body.farmName !== "string" || body.farmName.trim().length < 2) {
        return fail("Farm name must be at least 2 characters", 422);
      }
      farm.farmName = body.farmName.trim();
    }

    if (body.district !== undefined) {
      if (typeof body.district !== "string" || body.district.trim().length === 0) {
        return fail("District cannot be empty", 422);
      }
      farm.district = body.district.trim();
    }

    if (body.farmingMethods !== undefined) {
      if (!Array.isArray(body.farmingMethods) || body.farmingMethods.length === 0) {
        return fail("At least one farming method is required", 422);
      }
      const validMethods = ["organic", "conventional", "integrated", "natural", "biodynamic"];
      const invalidMethod = body.farmingMethods.find((m: string) => !validMethods.includes(m));
      if (invalidMethod) {
        return fail(`Invalid farming method: ${invalidMethod}`, 422);
      }
      farm.farmingMethods = body.farmingMethods;
    }

    if (body.description !== undefined) farm.description = body.description?.trim() ?? "";
    if (body.state !== undefined) farm.state = body.state?.trim();
    if (body.postalCode !== undefined) farm.postalCode = body.postalCode?.trim() || undefined;
    if (body.fullAddress !== undefined) farm.fullAddress = body.fullAddress?.trim() ?? "";
    if (body.farmSize !== undefined) farm.farmSize = Number(body.farmSize) || 0;
    if (body.farmSizeUnit !== undefined) farm.farmSizeUnit = body.farmSizeUnit;
    if (body.photos !== undefined) {
      farm.photos = Array.isArray(body.photos) ? body.photos.filter(Boolean) : [];
    }
    if (body.certifications !== undefined) {
      farm.certifications = Array.isArray(body.certifications) ? body.certifications : [];
    }

    await farm.save();

    await User.findByIdAndUpdate(farmerId, {
      $set: {
        farmName: farm.farmName,
        "location.district": farm.district,
      },
    });

    return ok({ farm });
  } catch (err) {
    return handleApiError(err);
  }
}
