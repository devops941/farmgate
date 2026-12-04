import mongoose, { Schema, Document, Model } from "mongoose";

export const ORDER_STATUSES = [
  "confirmed",
  "preparing",
  "ready",
  "collected",
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrderStatusHistory {
  status: OrderStatus;
  note?: string;
  changedBy: mongoose.Types.ObjectId;
  changedByRole: "farmer" | "buyer" | "admin";
  changedAt: Date;
}

export interface IOrder extends Document {
  _id: mongoose.Types.ObjectId;
  orderNumber: string;
  requestId: mongoose.Types.ObjectId;
  listingId: mongoose.Types.ObjectId;
  buyerId: mongoose.Types.ObjectId;
  farmerId: mongoose.Types.ObjectId;
  quantity: number;
  sellingUnit: string;
  unitPrice: number;
  totalAmount: number;
  pickupDetails: {
    location: string;
    scheduledSlot: string;
    instructions?: string;
  };
  status: OrderStatus;
  stockRestored: boolean;
  statusHistory: IOrderStatusHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const OrderStatusHistorySchema = new Schema<IOrderStatusHistory>(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, trim: true, maxlength: 300 },
    changedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    changedByRole: { type: String, enum: ["farmer", "buyer", "admin"], required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    requestId: { type: Schema.Types.ObjectId, ref: "BuyerRequest", required: true, unique: true },
    listingId: { type: Schema.Types.ObjectId, ref: "ProduceListing", required: true, index: true },
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    farmerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    sellingUnit: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0.01 },
    totalAmount: { type: Number, required: true, min: 0.01 },
    pickupDetails: {
      location: { type: String, required: true, trim: true },
      scheduledSlot: { type: String, default: "To be scheduled", trim: true },
      instructions: { type: String, default: "", trim: true },
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "confirmed",
      index: true,
    },
    stockRestored: { type: Boolean, default: false },
    statusHistory: { type: [OrderStatusHistorySchema], default: [] },
  },
  { timestamps: true }
);

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);
