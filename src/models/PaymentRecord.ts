import { Schema, model, models, Document, Types } from 'mongoose';

export type PaymentMethod = 'cash_on_pickup' | 'upi' | 'bank_transfer' | 'other';
export type PaymentStatus = 'pending' | 'submitted' | 'verified' | 'rejected' | 'refunded';

export interface IPaymentRecord extends Document {
  orderId: Types.ObjectId;
  buyerId: Types.ObjectId;
  farmerId: Types.ObjectId;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  referenceNumber?: string;
  transactionId?: string;
  submittedAt?: Date;
  verifiedAt?: Date;
  verifiedBy?: Types.ObjectId;
  rejectionReason?: string;
  receiptUrl?: string;
  notes?: string;
  refundAmount: number;
  refundedAt?: Date;
  refundReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentRecordSchema = new Schema<IPaymentRecord>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentMethod: {
      type: String,
      enum: ['cash_on_pickup', 'upi', 'bank_transfer', 'other'],
      default: 'cash_on_pickup',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'submitted', 'verified', 'rejected', 'refunded'],
      default: 'pending',
      index: true,
    },
    referenceNumber: {
      type: String,
      default: undefined,
    },
    transactionId: {
      type: String,
      default: undefined,
    },
    submittedAt: {
      type: Date,
      default: undefined,
    },
    verifiedAt: {
      type: Date,
      default: undefined,
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: undefined,
    },
    rejectionReason: {
      type: String,
      default: undefined,
    },
    receiptUrl: {
      type: String,
      default: undefined,
    },
    notes: {
      type: String,
      maxlength: 300,
      default: undefined,
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundedAt: {
      type: Date,
      default: undefined,
    },
    refundReason: {
      type: String,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes already created: orderId, buyerId, farmerId, paymentStatus

export const PaymentRecord = models.PaymentRecord || model<IPaymentRecord>('PaymentRecord', paymentRecordSchema);

export default PaymentRecord;
