import mongoose, { Schema, Document, Model } from "mongoose";

export const FLAG_REASONS = [
  "misleading_info",
  "expired_produce",
  "pricing_issue",
  "duplicate",
  "other",
] as const;
export type FlagReason = (typeof FLAG_REASONS)[number];

export type FlagResolutionStatus =
  | "open"
  | "dismissed"
  | "listing_hidden"
  | "account_flagged";

export interface IFlaggedListing extends Document {
  _id: mongoose.Types.ObjectId;
  listingId: mongoose.Types.ObjectId;
  reportedBy: mongoose.Types.ObjectId;
  reason: FlagReason;
  details?: string;
  resolutionStatus: FlagResolutionStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FlaggedListingSchema = new Schema<IFlaggedListing>(
  {
    listingId: { type: Schema.Types.ObjectId, ref: "ProduceListing", required: true, index: true },
    reportedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, enum: FLAG_REASONS, required: true },
    details: { type: String, trim: true, maxlength: 500 },
    resolutionStatus: {
      type: String,
      enum: ["open", "dismissed", "listing_hidden", "account_flagged"],
      default: "open",
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewNote: { type: String, trim: true, maxlength: 400 },
  },
  { timestamps: true }
);

export const FlaggedListing: Model<IFlaggedListing> =
  mongoose.models.FlaggedListing ||
  mongoose.model<IFlaggedListing>("FlaggedListing", FlaggedListingSchema);
