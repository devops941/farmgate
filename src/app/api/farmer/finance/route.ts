import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { Expense } from "@/models/Expense";
import { PaymentRecord } from "@/models/PaymentRecord";
import { requireRole } from "@/lib/rbac";
import { generateSimplePdfReport } from "@/lib/pdf";
import { handleApiError, ok } from "@/lib/api-response";

const createExpenseSchema = z.object({
  category: z.enum([
    "seeds",
    "fertilizer",
    "pesticides",
    "labor",
    "irrigation",
    "equipment",
    "transport",
    "packaging",
    "other",
  ]),
  description: z.string().trim().min(2).max(300),
  amount: z.coerce.number().positive(),
  expenseDate: z.coerce.date().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    await connectDB();

    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format");

    const [orders, expenses, payments] = await Promise.all([
      Order.find({ farmerId: session.user.id }).sort({ createdAt: -1 }).lean(),
      Expense.find({ farmerId: session.user.id }).sort({ expenseDate: -1 }).lean(),
      PaymentRecord.find({ farmerId: session.user.id }).lean(),
    ]);

    const realizedOrders = orders.filter(
      (o) => o.status === "collected" || o.status === "completed"
    );
    const realizedRevenue = realizedOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const confirmedPayments = payments
      .filter((p) => p.status === "verified" || p.status === "confirmed")
      .reduce((s, p) => s + p.amount, 0);

    if (format === "pdf") {
      const pdfBytes = generateSimplePdfReport(
        "FarmGate Connect - Farmer Sales Report",
        `Generated: ${new Date().toLocaleDateString()} | Realized Revenue: INR ${realizedRevenue.toFixed(2)}`,
        ["Order #", "Quantity", "Status", "Amount (INR)"],
        realizedOrders.map((o) => ({
          col1: o.orderNumber,
          col2: `${o.quantity} ${o.sellingUnit}`,
          col3: o.status,
          col4: o.totalAmount.toFixed(2),
        }))
      );

      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="farmgate-farmer-sales.pdf"',
        },
      });
    }

    return ok({
      summary: {
        realizedRevenue,
        confirmedPayments,
        outstandingPayments: Math.max(0, realizedRevenue - confirmedPayments),
        totalExpenses,
        estimatedProfit: realizedRevenue - totalExpenses,
        averageOrderValue:
          realizedOrders.length > 0 ? realizedRevenue / realizedOrders.length : 0,
      },
      expenses,
      recentRealizedOrders: realizedOrders.slice(0, 20),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["farmer"]);
    const body = await req.json();
    const parsed = createExpenseSchema.parse(body);

    await connectDB();
    const expense = await Expense.create({
      farmerId: session.user.id,
      ...parsed,
      expenseDate: parsed.expenseDate ?? new Date(),
    });

    return ok(expense, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
