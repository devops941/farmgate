import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { ProduceListing } from "@/models/ProduceListing";
import { Order } from "@/models/Order";

export async function GET() {
  try {
    await connectDB();

    const [totalFarmers, totalListings, activeDistricts, completedOrders] = await Promise.all([
      User.countDocuments({ role: "farmer", accountStatus: "active" }),
      ProduceListing.countDocuments({ status: "active" }),
      ProduceListing.distinct("pickupLocation.district", { status: "active" }),
      Order.countDocuments({ status: "collected" }),
    ]);

    return NextResponse.json({
      ok: true,
      data: {
        totalFarmers,
        totalListings,
        districtsCount: activeDistricts.length,
        completedOrders,
      },
    });
  } catch (err) {
    console.error("[/api/stats] error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Failed to fetch platform statistics",
      },
      { status: 500 }
    );
  }
}
