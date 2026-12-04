import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { ProduceListing } from "@/models/ProduceListing";
import { requireAuth } from "@/lib/rbac";
import { toCsv } from "@/lib/csv";
import { handleApiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    await connectDB();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") ?? "orders";

    if (type === "stock" && session.user.role !== "buyer") {
      const filter =
        session.user.role === "farmer" ? { farmerId: session.user.id } : {};
      const listings = await ProduceListing.find(filter)
        .populate("categoryId", "name")
        .lean();

      const rows = listings.map((item) => ({
        title: item.title,
        variety: item.cropVariety,
        category:
          (item.categoryId as unknown as { name?: string })?.name ?? "Uncategorized",
        unit: item.sellingUnit,
        initialQuantity: item.initialQuantity,
        availableQuantity: item.availableQuantity,
        askingPrice: item.askingPrice,
        status: item.status,
        district: item.pickupLocation.district,
      }));

      const csv = toCsv(
        [
          { key: "title", label: "Produce Title" },
          { key: "variety", label: "Variety" },
          { key: "category", label: "Category" },
          { key: "unit", label: "Unit" },
          { key: "initialQuantity", label: "Initial Qty" },
          { key: "availableQuantity", label: "Available Qty" },
          { key: "askingPrice", label: "Asking Price" },
          { key: "status", label: "Status" },
          { key: "district", label: "District" },
        ],
        rows
      );

      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="farmgate-stock-report.csv"',
        },
      });
    }

    const orderFilter: Record<string, unknown> = {};
    if (session.user.role === "farmer") orderFilter.farmerId = session.user.id;
    if (session.user.role === "buyer") orderFilter.buyerId = session.user.id;

    const orders = await Order.find(orderFilter)
      .populate("listingId", "title")
      .sort({ createdAt: -1 })
      .lean();

    const rows = orders.map((o) => ({
      orderNumber: o.orderNumber,
      produce: (o.listingId as unknown as { title?: string })?.title ?? "",
      quantity: o.quantity,
      unit: o.sellingUnit,
      unitPrice: o.unitPrice,
      totalAmount: o.totalAmount,
      status: o.status,
      pickupSlot: o.pickupDetails.scheduledSlot,
      createdAt: new Date(o.createdAt).toISOString(),
    }));

    const csv = toCsv(
      [
        { key: "orderNumber", label: "Order Number" },
        { key: "produce", label: "Produce" },
        { key: "quantity", label: "Quantity" },
        { key: "unit", label: "Unit" },
        { key: "unitPrice", label: "Unit Price" },
        { key: "totalAmount", label: "Total Amount" },
        { key: "status", label: "Status" },
        { key: "pickupSlot", label: "Pickup Slot" },
        { key: "createdAt", label: "Created At" },
      ],
      rows
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="farmgate-orders-report.csv"',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
