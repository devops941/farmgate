import { NextRequest } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { requireAuth } from "@/lib/rbac";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const sendMessageSchema = z.object({
  recipientId: z.string().min(1),
  subject: z.string().trim().max(200).optional(),
  body: z.string().trim().min(1).max(2000),
  listingId: z.string().optional(),
  orderId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    await connectDB();

    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");

    if (conversationId) {
      const conv = await Conversation.findById(conversationId);
      if (!conv) throw new AppError("Conversation not found", 404);
      const isParticipant = conv.participants.some(
        (p: mongoose.Types.ObjectId) => p.toString() === session.user.id
      );
      if (!isParticipant && session.user.role !== "admin") {
        throw new AppError("Forbidden", 403);
      }

      const messages = await Message.find({ conversationId })
        .populate("senderId", "name role")
        .sort({ createdAt: 1 })
        .lean();
      return ok({ conversation: conv, messages });
    }

    const conversations = await Conversation.find({
      participants: new mongoose.Types.ObjectId(session.user.id),
    })
      .populate("participants", "name role farmName")
      .sort({ lastMessageAt: -1 })
      .lean();

    return ok(conversations);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const parsed = sendMessageSchema.parse(body);

    await connectDB();
    const senderObj = new mongoose.Types.ObjectId(session.user.id);
    const recipientObj = new mongoose.Types.ObjectId(parsed.recipientId);

    let conv = await Conversation.findOne({
      participants: { $all: [senderObj, recipientObj] },
    });

    if (!conv) {
      conv = await Conversation.create({
        participants: [senderObj, recipientObj],
        subject: parsed.subject || "Produce Enquiry",
        listingId: parsed.listingId || undefined,
        orderId: parsed.orderId || undefined,
      });
    }

    const msg = await Message.create({
      conversationId: conv._id,
      senderId: senderObj,
      senderRole: session.user.role,
      content: parsed.body,
    });

    conv.lastMessage = parsed.body.slice(0, 120);
    conv.lastMessageAt = new Date();
    await conv.save();

    return ok({ conversation: conv, message: msg }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
