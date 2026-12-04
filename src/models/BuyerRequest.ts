import mongoose, { Schema, Document, Model } from "mongoose";

export type BuyerRequestStatus = "pending" | "accepted" | "rejected" | "cancelled_by_buyer";

export interface IBuyerRequest extends Document {
  _id: mongoose.Types.ObjectId;
  listingId: mongoose.Types.ObjectId;
  buyerId: mongoose.Types.ObjectId;
  farmerId: mongoose.Types.ObjectId;
  requestedQuantity: number;
  unitPriceSnapshot: number;
  quotedTotal: number;
  preferredPickupWindow?: string;
  buyerNotes?: string;
  status: BuyerRequestStatus;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BuyerRequestSchema = new Schema<IBuyerRequest>(
  {
    listingId: { type: Schema.Types.ObjectId, ref: "ProduceListing", required: true, index: true },
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    farmerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    requestedQuantity: { type: Number, required: true, min: 1 },
    unitPriceSnapshot: { type: Number, required: true, min: 0.01 },
    quotedTotal: { type: Number, required: true, min: 0.01 },
    preferredPickupWindow: { type: String, trim: true, maxlength: 160 },
    buyerNotes: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled_by_buyer"],
      default: "pending",
      index: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

export const BuyerRequest: Model<IBuyerRequest> =
  mongoose.models.BuyerRequest ||
  mongoose.model<IBuyerRequest>("BuyerRequest", BuyerRequestSchema);
