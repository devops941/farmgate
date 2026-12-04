import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { InventoryBatch } from "@/models/InventoryBatch";
import { requireRole } from "@/lib/rbac";
import { toCsv } from "@/lib/csv";
import { handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireRole(["farmer"]);
    await connectDB();

    const batches = await InventoryBatch.find({ farmerId: session.user.id })
      .populate("listingId", "title")
      .sort({ createdAt: -1 })
      .lean();

    const rows = batches.map((b) => ({
      batchNumber: b.batchNumber,
      produce: (b.listingId as unknown as { title?: string })?.title ?? "",
      source: b.batchSource,
      total: b.totalQuantity,
      available: b.availableQuantity,
      reserved: b.reservedQuantity,
      sold: b.soldQuantity,
      damaged: b.damagedQuantity,
      wastage: b.wastageQuantity,
      unit: b.sellingUnit,
      harvestDate: new Date(b.harvestDate).toISOString().slice(0, 10),
    }));

    const csv = toCsv(
      [
        { key: "batchNumber", label: "Batch #" },
        { key: "produce", label: "Produce" },
        { key: "source", label: "Source" },
        { key: "total", label: "Total Qty" },
        { key: "available", label: "Available" },
        { key: "reserved", label: "Reserved" },
        { key: "sold", label: "Sold" },
        { key: "damaged", label: "Damaged" },
        { key: "wastage", label: "Wastage" },
        { key: "unit", label: "Unit" },
        { key: "harvestDate", label: "Harvest Date" },
      ],
      rows
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="farmgate-inventory-batches.csv"',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
