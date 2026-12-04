import { Schema, model, models, Document, Types } from 'mongoose';

export interface IPickupSlot extends Document {
  farmerId: Types.ObjectId;
  slotDate: Date;
  startTime: string;
  endTime: string;
  location: string;
  district: string;
  instructions?: string;
  maxCapacity: number;
  bookedCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pickupSlotSchema = new Schema<IPickupSlot>(
  {
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    slotDate: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(v),
        message: 'startTime must be in HH:MM format',
      },
    },
    endTime: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(v),
        message: 'endTime must be in HH:MM format',
      },
    },
    location: {
      type: String,
      required: true,
      maxlength: 300,
    },
    district: {
      type: String,
      required: true,
    },
    instructions: {
      type: String,
      maxlength: 500,
      default: undefined,
    },
    maxCapacity: {
      type: Number,
      required: true,
      min: 1,
      default: 10,
    },
    bookedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index on farmerId, slotDate, startTime
pickupSlotSchema.index({ farmerId: 1, slotDate: 1, startTime: 1 });

export const PickupSlot = models.PickupSlot || model<IPickupSlot>('PickupSlot', pickupSlotSchema);

export default PickupSlot;
