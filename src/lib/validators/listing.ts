import { z } from "zod";
import { SELLING_UNITS } from "@/models/ProduceListing";

export const QUALITY_GRADES = ["A", "B", "C", "premium"] as const;
export type QualityGrade = (typeof QUALITY_GRADES)[number];

export const FARMING_METHODS = [
  "organic",
  "conventional",
  "integrated",
  "natural",
  "biodynamic",
] as const;
export type FarmingMethod = (typeof FARMING_METHODS)[number];

export const createListingSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140),
  cropVariety: z.string().trim().min(2, "Crop variety is required").max(100),
  description: z.string().trim().max(1000).optional(),
  photos: z.array(z.string().trim().min(1)).max(5).optional().default([]),
  sellingUnit: z.enum(SELLING_UNITS),
  initialQuantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  askingPrice: z.coerce.number().positive("Asking price must be positive"),
  minimumOrderQuantity: z.coerce.number().int().min(1).optional().default(1),
  harvestDate: z.coerce.date(),
  availabilityEndDate: z.coerce.date().optional(),
  qualityGrade: z.enum(QUALITY_GRADES).optional().default("A"),
  farmingMethod: z.enum(FARMING_METHODS).optional(),
  pickupLocation: z.object({
    district: z.string().trim().min(2, "District is required"),
    town: z.string().trim().min(2, "Town is required"),
    instructions: z.string().trim().max(300).optional().default(""),
  }),
  status: z.enum(["active", "paused"]).optional().default("active"),
});

export const updateListingSchema = createListingSchema
  .partial()
  .extend({
    availableQuantity: z.coerce.number().int().min(0).optional(),
    status: z.enum(["active", "paused", "sold_out", "archived"]).optional(),
  });
