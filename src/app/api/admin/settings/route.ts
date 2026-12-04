import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { SystemSettings } from "@/models/SystemSettings";
import { AuditLog } from "@/models/AuditLog";
import { requireRole } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, ok } from "@/lib/api-response";

const settingsSchema = z.object({
  platformName: z.string().trim().min(2).max(120).optional(),
  defaultCurrency: z.string().trim().min(1).max(10).optional(),
  cancellationWindowHours: z.coerce.number().int().min(1).max(168).optional(),
  maintenanceMode: z.boolean().optional(),
  announcementBanner: z.string().max(400).optional(),
});

const DEFAULT_CONFIG = {
  platformName: "FarmGate Connect",
  defaultCurrency: "INR",
  cancellationWindowHours: 24,
  maintenanceMode: false,
  announcementBanner: "",
};

export async function GET(req: NextRequest) {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const { searchParams } = new URL(req.url);
    const actionFilter = searchParams.get("action")?.trim();

    let doc = await SystemSettings.findOne({ key: "platform_config" }).lean();
    if (!doc) {
      await SystemSettings.create({
        key: "platform_config",
        value: DEFAULT_CONFIG,
        category: "general",
        label: "Platform Configuration",
        isPublic: true,
      });
      doc = await SystemSettings.findOne({ key: "platform_config" }).lean();
    }

    const logFilter: Record<string, unknown> = {};
    if (actionFilter) {
      logFilter.action = { $regex: actionFilter, $options: "i" };
    }

    const auditLogs = await AuditLog.find(logFilter)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const settings =
      (doc as unknown as { value?: Record<string, unknown> })?.value ?? DEFAULT_CONFIG;

    return ok({ settings, auditLogs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["admin"]);
    const parsed = settingsSchema.parse(await req.json());

    await connectDB();
    const existing = await SystemSettings.findOne({ key: "platform_config" });
    const mergedValue = {
      ...DEFAULT_CONFIG,
      ...((existing?.value as Record<string, unknown>) ?? {}),
      ...parsed,
    };

    const updated = await SystemSettings.findOneAndUpdate(
      { key: "platform_config" },
      {
        $set: {
          value: mergedValue,
          category: "general",
          label: "Platform Configuration",
          isPublic: true,
        },
      },
      { upsert: true, new: true }
    );

    await recordAuditLog({
      actorId: session.user.id,
      actorRole: "admin",
      action: "settings_updated",
      entityType: "SystemSettings",
      entityId: updated._id.toString(),
      description: "Administrator updated platform system settings.",
    });

    return ok(mergedValue);
  } catch (error) {
    return handleApiError(error);
  }
}
