import mongoose, { Document, ObjectId, Schema } from 'mongoose';

export interface IBulkPurchaseRequest extends Document {
  buyerId: ObjectId;
  categoryId: ObjectId;
  productDescription: string;
  requiredQuantity: number;
  requiredUnit: string;
  requiredByDate: Date;
  targetPricePerUnit?: number;
  location?: string;
  district?: string;
  additionalRequirements?: string;
  status: 'open' | 'receiving_quotes' | 'negotiating' | 'completed' | 'cancelled' | 'expired';
  receivedQuotations: number;
  selectedQuotationId?: ObjectId;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const bulkPurchaseRequestSchema = new Schema<IBulkPurchaseRequest>(
  {
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    productDescription: {
      type: String,
      required: true,
      maxlength: 300,
    },
    requiredQuantity: {
      type: Number,
      required: true,
      min: 1,
    },
    requiredUnit: {
      type: String,
      required: true,
    },
    requiredByDate: {
      type: Date,
      required: true,
    },
    targetPricePerUnit: {
      type: Number,
    },
    location: {
      type: String,
    },
    district: {
      type: String,
    },
    additionalRequirements: {
      type: String,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['open', 'receiving_quotes', 'negotiating', 'completed', 'cancelled', 'expired'],
      default: 'open',
      index: true,
    },
    receivedQuotations: {
      type: Number,
      default: 0,
    },
    selectedQuotationId: {
      type: Schema.Types.ObjectId,
      ref: 'Quotation',
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient querying
bulkPurchaseRequestSchema.index({ buyerId: 1, status: 1 });
bulkPurchaseRequestSchema.index({ categoryId: 1, status: 1 });
bulkPurchaseRequestSchema.index({ status: 1, expiresAt: 1 });
bulkPurchaseRequestSchema.index({ createdAt: -1 });

export const BulkPurchaseRequest =
  mongoose.models.BulkPurchaseRequest ||
  mongoose.model<IBulkPurchaseRequest>('BulkPurchaseRequest', bulkPurchaseRequestSchema);
