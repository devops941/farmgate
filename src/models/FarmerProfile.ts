import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IFarmerProfile extends Document {
  userId: Types.ObjectId;
  bio?: string;
  farmingExperience?: number;
  specializations?: string[];
  farmingMethods?: 'organic' | 'conventional' | 'integrated' | 'natural' | 'biodynamic';
  totalFarmArea?: number;
  farmAreaUnit?: 'acres' | 'hectares' | 'guntas' | 'cents';
  bankAccountName?: string;
  upiId?: string;
  isPublicProfile?: boolean;
  avgRating?: number;
  totalReviews?: number;
  totalSales?: number;
  verificationStatus?: 'not_submitted' | 'pending' | 'approved' | 'rejected' | 'revoked';
  verifiedAt?: Date;
  verifiedBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const FarmerProfileSchema = new Schema<IFarmerProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
      sparse: true,
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },
    farmingExperience: {
      type: Number,
      min: [0, 'Farming experience cannot be negative'],
      default: 0,
    },
    specializations: {
      type: [String],
      default: [],
    },
    farmingMethods: {
      type: String,
      enum: {
        values: ['organic', 'conventional', 'integrated', 'natural', 'biodynamic'],
        message: '{VALUE} is not a valid farming method',
      },
    },
    totalFarmArea: {
      type: Number,
      min: [0, 'Farm area cannot be negative'],
      default: 0,
    },
    farmAreaUnit: {
      type: String,
      enum: {
        values: ['acres', 'hectares', 'guntas', 'cents'],
        message: '{VALUE} is not a valid farm area unit',
      },
      default: 'acres',
    },
    bankAccountName: {
      type: String,
      default: '',
    },
    upiId: {
      type: String,
      match: [/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/, 'Please provide a valid UPI ID'],
    },
    isPublicProfile: {
      type: Boolean,
      default: true,
    },
    avgRating: {
      type: Number,
      min: [0, 'Rating cannot be negative'],
      max: [5, 'Rating cannot exceed 5'],
      default: 0,
    },
    totalReviews: {
      type: Number,
      min: [0, 'Total reviews cannot be negative'],
      default: 0,
    },
    totalSales: {
      type: Number,
      min: [0, 'Total sales cannot be negative'],
      default: 0,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ['not_submitted', 'pending', 'approved', 'rejected', 'revoked'],
        message: '{VALUE} is not a valid verification status',
      },
      default: 'not_submitted',
      index: true,
    },
    verifiedAt: {
      type: Date,
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes
FarmerProfileSchema.index({ userId: 1 }, { unique: true, sparse: true });
FarmerProfileSchema.index({ verificationStatus: 1 });

// Export model
export const FarmerProfile =
  mongoose.models.FarmerProfile ||
  mongoose.model<IFarmerProfile>('FarmerProfile', FarmerProfileSchema);
