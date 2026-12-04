import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { SupportTicket } from "@/models/SupportTicket";
import { requireAuth } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

const createTicketSchema = z.object({
  subject: z.string().trim().min(3).max(200),
  category: z
    .enum([
      "order_issue",
      "payment_issue",
      "listing_issue",
      "account_issue",
      "verification",
      "bulk_order",
      "technical",
      "other",
    ])
    .default("other"),
  description: z.string().trim().min(5).max(2000),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
});

export async function GET() {
  try {
    const session = await requireAuth();
    await connectDB();

    const filter = session.user.role === "admin" ? {} : { createdBy: session.user.id };
    const tickets = await SupportTicket.find(filter)
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    return ok(tickets);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const parsed = createTicketSchema.parse(body);

    await connectDB();
    const ticket = await SupportTicket.create({
      ticketNumber: `TKT-${Date.now().toString().slice(-6)}`,
      createdBy: session.user.id,
      createdByRole: session.user.role,
      ...parsed,
      status: "open",
    });

    return ok(ticket, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
