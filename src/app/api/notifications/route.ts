import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";
import { requireAuth } from "@/lib/rbac";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await requireAuth();
    await connectDB();

    const notifications = await Notification.find({ userId: session.user.id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return ok({ notifications, unreadCount });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json().catch(() => ({}));
    const { notificationId } = z
      .object({ notificationId: z.string().optional() })
      .parse(body);

    await connectDB();
    if (notificationId) {
      await Notification.findOneAndUpdate(
        { _id: notificationId, userId: session.user.id },
        { $set: { isRead: true, readAt: new Date() } }
      );
    } else {
      await Notification.updateMany(
        { userId: session.user.id, isRead: false },
        { $set: { isRead: true, readAt: new Date() } }
      );
    }

    return ok({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}
