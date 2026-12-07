import mongoose, { Document, Schema, Types } from 'mongoose';

export type NegotiationAction =
  | 'quotation'
  | 'counteroffer'
  | 'accepted'
  | 'rejected'
  | 'expired';

export type NegotiationStatus =
  | 'active'
  | 'completed'
  | 'rejected'
  | 'expired';

export interface INegotiationRound {
  roundNumber: number;
  initiatedBy: Types.ObjectId;
  initiatedByRole: string;
  action: NegotiationAction;
  offeredQuantity: number;
  offeredUnit: string;
  offeredUnitPrice: number;
  offeredTotal: number;
  message?: string;
  createdAt: Date;
}

export interface INegotiation extends Document {
  quotationId: Types.ObjectId;
  bulkRequestId: Types.ObjectId;
  farmerId: Types.ObjectId;
  buyerId: Types.ObjectId;
  rounds: INegotiationRound[];
  currentStatus: NegotiationStatus;
  finalPrice?: number;
  finalQuantity?: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const negotiationRoundSchema = new Schema<INegotiationRound>(
  {
    roundNumber: {
      type: Number,
      required: [true, 'Round number is required'],
    },
    initiatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Initiator ID is required'],
    },
    initiatedByRole: {
      type: String,
      required: [true, 'Initiator role is required'],
    },
    action: {
      type: String,
      enum: ['quotation', 'counteroffer', 'accepted', 'rejected', 'expired'],
      required: [true, 'Action is required'],
    },
    offeredQuantity: {
      type: Number,
      required: [true, 'Offered quantity is required'],
    },
    offeredUnit: {
      type: String,
      required: [true, 'Offered unit is required'],
    },
    offeredUnitPrice: {
      type: Number,
      required: [true, 'Offered unit price is required'],
    },
    offeredTotal: {
      type: Number,
      required: [true, 'Offered total is required'],
    },
    message: {
      type: String,
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const negotiationSchema = new Schema<INegotiation>(
  {
    quotationId: {
      type: Schema.Types.ObjectId,
      ref: 'Quotation',
      required: [true, 'Quotation ID is required'],
      index: true,
    },
    bulkRequestId: {
      type: Schema.Types.ObjectId,
      ref: 'BulkPurchaseRequest',
      required: [true, 'Bulk Request ID is required'],
      index: true,
    },
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
    },
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
    },
    rounds: {
      type: [negotiationRoundSchema],
      default: [],
    },
    currentStatus: {
      type: String,
      enum: ['active', 'completed', 'rejected', 'expired'],
      default: 'active',
    },
    finalPrice: {
      type: Number,
      required: false,
    },
    finalQuantity: {
      type: Number,
      required: false,
    },
    completedAt: {
      type: Date,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Negotiation =
  mongoose.models.Negotiation || mongoose.model<INegotiation>('Negotiation', negotiationSchema);
