import { Schema, model, models, Document, Types } from 'mongoose';

export type PickupBookingStatus = 'scheduled' | 'ready' | 'collected' | 'missed' | 'rescheduled' | 'cancelled';

export interface IPickupBooking extends Document {
  orderId: Types.ObjectId;
  pickupSlotId?: Types.ObjectId;
  buyerId: Types.ObjectId;
  farmerId: Types.ObjectId;
  pickupCode: string;
  qrCodeData?: string;
  status: PickupBookingStatus;
  scheduledDate?: Date;
  collectedAt?: Date;
  missedAt?: Date;
  collectedBy?: Types.ObjectId;
  verificationNotes?: string;
  isCodeUsed: boolean;
  codeExpiresAt?: Date;
  rescheduledFrom?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const pickupBookingSchema = new Schema<IPickupBooking>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
      index: true,
    },
    pickupSlotId: {
      type: Schema.Types.ObjectId,
      ref: 'PickupSlot',
      index: true,
      default: undefined,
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
    pickupCode: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => /^[A-Z0-9]{6}$/.test(v),
        message: 'pickupCode must be 6 alphanumeric characters',
      },
      index: true,
    },
    qrCodeData: {
      type: String,
      default: undefined,
    },
    status: {
      type: String,
      enum: ['scheduled', 'ready', 'collected', 'missed', 'rescheduled', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    scheduledDate: {
      type: Date,
      default: undefined,
    },
    collectedAt: {
      type: Date,
      default: undefined,
    },
    missedAt: {
      type: Date,
      default: undefined,
    },
    collectedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: undefined,
    },
    verificationNotes: {
      type: String,
      default: undefined,
    },
    isCodeUsed: {
      type: Boolean,
      default: false,
      index: true,
    },
    codeExpiresAt: {
      type: Date,
      default: undefined,
    },
    rescheduledFrom: {
      type: Schema.Types.ObjectId,
      ref: 'PickupBooking',
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

// Index on orderId already created as unique
// Indexes on buyerId, farmerId, pickupCode already created above

export const PickupBooking = models.PickupBooking || model<IPickupBooking>('PickupBooking', pickupBookingSchema);

export default PickupBooking;
