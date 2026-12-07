import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IFarmerFollower extends Document {
  buyerId: Types.ObjectId;
  farmerId: Types.ObjectId;
  notifyOnNewListing: boolean;
  notifyOnRestock: boolean;
  followedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const farmerFollowerSchema = new Schema<IFarmerFollower>(
  {
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
      index: true,
    },
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
      index: true,
    },
    notifyOnNewListing: {
      type: Boolean,
      default: true,
    },
    notifyOnRestock: {
      type: Boolean,
      default: false,
    },
    followedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index on [buyerId, farmerId]
farmerFollowerSchema.index({ buyerId: 1, farmerId: 1 }, { unique: true });

export const FarmerFollower =
  mongoose.models.FarmerFollower ||
  mongoose.model<IFarmerFollower>('FarmerFollower', farmerFollowerSchema);
