import { NextRequest } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Dispute } from "@/models/Dispute";
import { SupportTicket } from "@/models/SupportTicket";
import "@/models/Order";
import "@/models/User";
import { requireRole } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const resolveSchema = z.object({
  kind: z.enum(["dispute", "ticket"]),
  id: z.string().min(1),
  status: z.string().min(1),
  resolutionNotes: z.string().max(1000).optional(),
});

export async function GET() {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const [disputes, tickets] = await Promise.all([
      Dispute.find()
        .populate("orderId", "orderNumber totalAmount")
        .populate("raisedBy", "name email role")
        .sort({ createdAt: -1 })
        .lean(),
      SupportTicket.find()
        .populate("createdBy", "name email role")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return ok({ disputes, tickets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["admin"]);
    const parsed = resolveSchema.parse(await req.json());

    await connectDB();
    if (parsed.kind === "dispute") {
      const updated = await Dispute.findByIdAndUpdate(
        parsed.id,
        {
          $set: {
            status: parsed.status,
            resolution: parsed.resolutionNotes,
            assignedTo: new mongoose.Types.ObjectId(session.user.id),
            ...(parsed.status.startsWith("resolved") || parsed.status === "closed"
              ? { resolvedAt: new Date() }
              : {}),
          },
        },
        { new: true }
      );
      if (!updated) throw new AppError("Dispute not found", 404);
      await recordAuditLog({
        actorId: session.user.id,
        actorRole: "admin",
        action: "dispute_updated",
        entityType: "Dispute",
        entityId: updated._id.toString(),
        description: `Updated dispute ${updated.disputeNumber} to ${parsed.status}`,
      });
      return ok(updated);
    }

    const updated = await SupportTicket.findByIdAndUpdate(
      parsed.id,
      {
        $set: {
          status: parsed.status,
          resolutionNotes: parsed.resolutionNotes,
          assignedTo: new mongoose.Types.ObjectId(session.user.id),
          ...(parsed.status === "resolved" ? { resolvedAt: new Date() } : {}),
        },
      },
      { new: true }
    );
    if (!updated) throw new AppError("Support ticket not found", 404);
    await recordAuditLog({
      actorId: session.user.id,
      actorRole: "admin",
      action: "ticket_updated",
      entityType: "SupportTicket",
      entityId: updated._id.toString(),
      description: `Updated support ticket ${updated.ticketNumber} to ${parsed.status}`,
    });
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
