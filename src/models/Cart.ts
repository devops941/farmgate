import { Schema, model, models, Document, Types } from 'mongoose';

export interface ICartItem {
  listingId: Types.ObjectId;
  farmerId: Types.ObjectId;
  quantity: number;
  sellingUnit: string;
  priceAtAdd: number;
  addedAt: Date;
}

export interface ICart extends Document {
  buyerId: Types.ObjectId;
  items: ICartItem[];
  totalItems: number;
  lastUpdated: Date;
  createdAt: Date;
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: 'ProduceListing',
      required: true,
    },
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    sellingUnit: {
      type: String,
      required: true,
    },
    priceAtAdd: {
      type: Number,
      required: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const cartSchema = new Schema<ICart>(
  {
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
    totalItems: {
      type: Number,
      default: 0,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

cartSchema.index({ buyerId: 1 }, { unique: true });

export const Cart = models.Cart || model<ICart>('Cart', cartSchema);
