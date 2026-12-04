import { AuditLog } from "@/models/AuditLog";
import mongoose from "mongoose";

interface RecordAuditInput {
  actorId: string;
  actorRole: string;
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
      actorId: new mongoose.Types.ObjectId(input.actorId),
      actorRole: input.actorRole,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      description: input.description,
      changes: input.changes,
    });
  } catch (err) {
    console.error("[AuditLog Error]", err);
  }
}
