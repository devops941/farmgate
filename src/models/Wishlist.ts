import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IWishlistItem {
  listingId: Types.ObjectId;
  addedAt: Date;
  notifyOnRestock: boolean;
  notifyOnPriceChange: boolean;
}

export interface IWishlist extends Document {
  buyerId: Types.ObjectId;
  items: IWishlistItem[];
  createdAt: Date;
  updatedAt: Date;
}

const wishlistItemSchema = new Schema<IWishlistItem>(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: 'ProduceListing',
      required: [true, 'Listing ID is required'],
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
    notifyOnRestock: {
      type: Boolean,
      default: false,
    },
    notifyOnPriceChange: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const wishlistSchema = new Schema<IWishlist>(
  {
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
      index: true,
      unique: true,
    },
    items: {
      type: [wishlistItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Wishlist =
  mongoose.models.Wishlist || mongoose.model<IWishlist>('Wishlist', wishlistSchema);
