import mongoose, { Schema, Document, Model } from "mongoose";

export const SELLING_UNITS = ["kg", "quintal", "crate", "bunch", "dozen", "litre"] as const;
export type SellingUnit = (typeof SELLING_UNITS)[number];

export type ListingStatus = "active" | "paused" | "sold_out" | "flagged_hidden" | "archived";

export const QUALITY_GRADES = ["A", "B", "C", "premium"] as const;
export type QualityGrade = (typeof QUALITY_GRADES)[number];

export const FARMING_METHODS_LIST = [
  "organic",
  "conventional",
  "integrated",
  "natural",
  "biodynamic",
] as const;
export type FarmingMethod = (typeof FARMING_METHODS_LIST)[number];

export interface IProduceListing extends Document {
  _id: mongoose.Types.ObjectId;
  farmerId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  title: string;
  cropVariety: string;
  description?: string;
  photos: string[];
  sellingUnit: SellingUnit;
  initialQuantity: number;
  availableQuantity: number;
  askingPrice: number;
  minimumOrderQuantity: number;
  harvestDate: Date;
  availabilityEndDate?: Date;
  qualityGrade: QualityGrade;
  farmingMethod?: FarmingMethod;
  pickupLocation: {
    district: string;
    town: string;
    instructions?: string;
  };
  status: ListingStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ProduceListingSchema = new Schema<IProduceListing>(
  {
    farmerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    cropVariety: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000 },
    photos: {
      type: [String],
      default: [],
      validate: [(v: string[]) => v.length <= 5, "Maximum 5 photos allowed"],
    },
    sellingUnit: { type: String, enum: SELLING_UNITS, required: true },
    initialQuantity: { type: Number, required: true, min: 1 },
    availableQuantity: { type: Number, required: true, min: 0 },
    askingPrice: { type: Number, required: true, min: 0.01 },
    minimumOrderQuantity: { type: Number, default: 1, min: 1 },
    harvestDate: { type: Date, required: true },
    availabilityEndDate: { type: Date },
    qualityGrade: { type: String, enum: QUALITY_GRADES, default: "A" },
    farmingMethod: { type: String, enum: FARMING_METHODS_LIST },
    pickupLocation: {
      district: { type: String, required: true, trim: true },
      town: { type: String, required: true, trim: true },
      instructions: { type: String, trim: true, default: "" },
    },
    status: {
      type: String,
      enum: ["active", "paused", "sold_out", "flagged_hidden", "archived"],
      default: "active",
    },
  },
  { timestamps: true }
);

ProduceListingSchema.index({ status: 1, categoryId: 1, askingPrice: 1 });
ProduceListingSchema.index({ "pickupLocation.district": 1, status: 1 });
ProduceListingSchema.index({ title: "text", cropVariety: "text" });

export const ProduceListing: Model<IProduceListing> =
  mongoose.models.ProduceListing ||
  mongoose.model<IProduceListing>("ProduceListing", ProduceListingSchema);
