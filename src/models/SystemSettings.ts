import mongoose, { Document, ObjectId, Schema } from 'mongoose';

export interface ISystemSettings extends Document {
  key: string;
  value: unknown;
  category: 'general' | 'currency' | 'listing' | 'order' | 'notification' | 'maintenance' | 'security' | 'commission';
  label: string;
  description?: string;
  isPublic: boolean;
  lastModifiedBy?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const systemSettingsSchema = new Schema<ISystemSettings>(
  {
    key: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    value: {
      type: Schema.Types.Mixed,
      required: true,
    },
    category: {
      type: String,
      enum: ['general', 'currency', 'listing', 'order', 'notification', 'maintenance', 'security', 'commission'],
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
      maxlength: 100,
    },
    description: {
      type: String,
      maxlength: 300,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    lastModifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient querying
systemSettingsSchema.index({ key: 1, category: 1 });
systemSettingsSchema.index({ category: 1, createdAt: -1 });

export const SystemSettings =
  mongoose.models.SystemSettings ||
  mongoose.model<ISystemSettings>('SystemSettings', systemSettingsSchema);
