import { z } from "zod";
import { ORDER_STATUSES } from "@/models/Order";

export const createRequestSchema = z.object({
  listingId: z.string().min(1, "Listing ID is required"),
  requestedQuantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  preferredPickupWindow: z.string().trim().max(160).optional(),
  buyerNotes: z.string().trim().max(500).optional(),
});

export const acceptRequestSchema = z.object({
  scheduledSlot: z.string().trim().max(160).optional(),
  instructions: z.string().trim().max(300).optional(),
});

export const rejectRequestSchema = z.object({
  rejectionReason: z.string().trim().min(3, "Please provide a reason").max(300),
});

export const updatePickupSchema = z.object({
  scheduledSlot: z.string().trim().min(2, "Pickup slot is required").max(160),
  instructions: z.string().trim().max(300).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
});
