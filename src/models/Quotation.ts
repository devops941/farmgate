import mongoose, { Document, Schema, Types } from 'mongoose';

export type QuotationStatus =
  | 'sent'
  | 'viewed'
  | 'accepted'
  | 'rejected'
  | 'countered'
  | 'expired';

export interface IQuotation extends Document {
  bulkRequestId: Types.ObjectId;
  farmerId: Types.ObjectId;
  buyerId: Types.ObjectId;
  listingId?: Types.ObjectId;
  quotedQuantity: number;
  quotedUnit: string;
  unitPrice: number;
  totalPrice: number;
  validUntil: Date;
  deliveryTerms?: string;
  additionalNotes?: string;
  status: QuotationStatus;
  viewedAt?: Date;
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const quotationSchema = new Schema<IQuotation>(
  {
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
      index: true,
    },
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
      index: true,
    },
    listingId: {
      type: Schema.Types.ObjectId,
      ref: 'ProduceListing',
      required: false,
    },
    quotedQuantity: {
      type: Number,
      required: [true, 'Quoted quantity is required'],
      min: [1, 'Quoted quantity must be at least 1'],
    },
    quotedUnit: {
      type: String,
      required: [true, 'Quoted unit is required'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative'],
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
    },
    validUntil: {
      type: Date,
      required: [true, 'Valid until date is required'],
    },
    deliveryTerms: {
      type: String,
      maxlength: [300, 'Delivery terms cannot exceed 300 characters'],
    },
    additionalNotes: {
      type: String,
      maxlength: [500, 'Additional notes cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: ['sent', 'viewed', 'accepted', 'rejected', 'countered', 'expired'],
      default: 'sent',
    },
    viewedAt: {
      type: Date,
      required: false,
    },
    respondedAt: {
      type: Date,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Quotation =
  mongoose.models.Quotation || mongoose.model<IQuotation>('Quotation', quotationSchema);
