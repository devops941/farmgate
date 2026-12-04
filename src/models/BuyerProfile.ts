import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IBuyerProfile extends Document {
  userId: Types.ObjectId;
  buyerType?: 'individual' | 'household' | 'retailer' | 'restaurant' | 'wholesale';
  businessName?: string;
  gstNumber?: string;
  preferredCategories?: Types.ObjectId[];
  preferredDistricts?: string[];
  totalOrders?: number;
  totalSpent?: number;
  avgOrderValue?: number;
  isVerifiedBusiness?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const BuyerProfileSchema = new Schema<IBuyerProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
      sparse: true,
    },
    buyerType: {
      type: String,
      enum: {
        values: ['individual', 'household', 'retailer', 'restaurant', 'wholesale'],
        message: '{VALUE} is not a valid buyer type',
      },
      default: 'individual',
    },
    businessName: {
      type: String,
      default: '',
    },
    gstNumber: {
      type: String,
      match: [/^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}Z\d$/, 'Please provide a valid GST number'],
    },
    preferredCategories: {
      type: [Schema.Types.ObjectId],
      ref: 'Category',
      default: [],
    },
    preferredDistricts: {
      type: [String],
      default: [],
    },
    totalOrders: {
      type: Number,
      min: [0, 'Total orders cannot be negative'],
      default: 0,
    },
    totalSpent: {
      type: Number,
      min: [0, 'Total spent cannot be negative'],
      default: 0,
    },
    avgOrderValue: {
      type: Number,
      min: [0, 'Average order value cannot be negative'],
      default: 0,
    },
    isVerifiedBusiness: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
BuyerProfileSchema.index({ userId: 1 }, { unique: true, sparse: true });

// Export model
export const BuyerProfile =
  mongoose.models.BuyerProfile ||
  mongoose.model<IBuyerProfile>('BuyerProfile', BuyerProfileSchema);
