import mongoose, { Document, ObjectId, Schema } from 'mongoose';

export interface IDispute extends Document {
  disputeNumber: string;
  orderId: ObjectId;
  raisedBy: ObjectId;
  raisedByRole: string;
  againstUserId: ObjectId;
  disputeType: 'quality_issue' | 'quantity_mismatch' | 'non_delivery' | 'payment_dispute' | 'fraud' | 'other';
  description: string;
  evidenceUrls: string[];
  status: 'open' | 'under_review' | 'awaiting_evidence' | 'resolved_farmer_favor' | 'resolved_buyer_favor' | 'resolved_mutual' | 'closed' | 'escalated';
  assignedTo?: ObjectId;
  adminNotes?: string;
  resolution?: string;
  resolvedAt?: Date;
  closedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const disputeSchema = new Schema<IDispute>(
  {
    disputeNumber: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    raisedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    raisedByRole: {
      type: String,
      required: true,
    },
    againstUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    disputeType: {
      type: String,
      enum: ['quality_issue', 'quantity_mismatch', 'non_delivery', 'payment_dispute', 'fraud', 'other'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    evidenceUrls: {
      type: [String],
      validate: {
        validator(v: string[]) {
          return v.length <= 5;
        },
        message: 'Maximum 5 evidence URLs allowed',
      },
      default: [],
    },
    status: {
      type: String,
      enum: ['open', 'under_review', 'awaiting_evidence', 'resolved_farmer_favor', 'resolved_buyer_favor', 'resolved_mutual', 'closed', 'escalated'],
      default: 'open',
      index: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    adminNotes: {
      type: String,
      maxlength: 1000,
    },
    resolution: {
      type: String,
      maxlength: 1000,
    },
    resolvedAt: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient querying
disputeSchema.index({ orderId: 1, status: 1 });
disputeSchema.index({ raisedBy: 1, status: 1 });
disputeSchema.index({ createdAt: -1 });

export const Dispute =
  mongoose.models.Dispute || mongoose.model<IDispute>('Dispute', disputeSchema);
