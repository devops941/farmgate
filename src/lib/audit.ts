import { AuditLog } from "@/models/AuditLog";
import mongoose from "mongoose";

interface RecordAuditInput {
  actorId: string;
  actorRole: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  changes?: Record<string, unknown>;
}

/**
 * Persists an administrative or security audit event without storing secrets.
 */
export async function recordAuditLog(input: RecordAuditInput): Promise<void> {
  try {
    await AuditLog.create({
      actor: new mongoose.Types.ObjectId(input.actorId),
      actorRole: input.actorRole,
      actorEmail: input.actorEmail || "admin@farmgate.local",
      action: input.action,
      entityType: input.entityType,
      entityId: mongoose.Types.ObjectId.isValid(input.entityId)
        ? new mongoose.Types.ObjectId(input.entityId)
        : undefined,
      entityIdentifier: input.description,
      changes: input.changes,
    });
  } catch (err) {
    console.error("[AuditLog Error]", err);
  }
}
