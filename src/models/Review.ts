import { Schema, model, models, Document, Types } from 'mongoose';

export interface IReview extends Document {
  orderId: Types.ObjectId;
  listingId: Types.ObjectId;
  farmerId: Types.ObjectId;
  buyerId: Types.ObjectId;
  overallRating: number;
  qualityRating?: number;
  freshnessRating?: number;
  farmerServiceRating?: number;
  title?: string;
  comment?: string;
  photos?: string[];
  isVerifiedPurchase: boolean;
  isEdited: boolean;
  editedAt?: Date;
  isHidden: boolean;
  hiddenBy?: Types.ObjectId;
  hiddenReason?: string;
  helpfulCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order ID is required'],
      unique: true,
      sparse: true,
    },
    listingId: {
      type: Schema.Types.ObjectId,
      ref: 'ProduceListing',
      required: [true, 'Listing ID is required'],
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
    overallRating: {
      type: Number,
      required: [true, 'Overall rating is required'],
      min: [1, 'Overall rating must be at least 1'],
      max: [5, 'Overall rating cannot exceed 5'],
    },
    qualityRating: {
      type: Number,
      min: [1, 'Quality rating must be at least 1'],
      max: [5, 'Quality rating cannot exceed 5'],
    },
    freshnessRating: {
      type: Number,
      min: [1, 'Freshness rating must be at least 1'],
      max: [5, 'Freshness rating cannot exceed 5'],
    },
    farmerServiceRating: {
      type: Number,
      min: [1, 'Farmer service rating must be at least 1'],
      max: [5, 'Farmer service rating cannot exceed 5'],
    },
    title: {
      type: String,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    comment: {
      type: String,
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
    photos: {
      type: [String],
      validate: {
        validator: (v: string[]) => v.length <= 3,
        message: 'Maximum 3 photos allowed',
      },
    },
    isVerifiedPurchase: {
      type: Boolean,
      default: true,
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
    },
    isHidden: {
      type: Boolean,
      default: false,
    },
    hiddenBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    hiddenReason: {
      type: String,
    },
    helpfulCount: {
      type: Number,
      default: 0,
      min: [0, 'Helpful count cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
reviewSchema.index({ listingId: 1 });
reviewSchema.index({ farmerId: 1 });
reviewSchema.index({ buyerId: 1 });
reviewSchema.index({ orderId: 1 }, { unique: true, sparse: true });

export const Review = models.Review || model<IReview>('Review', reviewSchema);
