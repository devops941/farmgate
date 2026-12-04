import { Schema, model, models, Document, Types } from 'mongoose';

export interface IInventoryBatch extends Document {
  farmerId: Types.ObjectId;
  listingId: Types.ObjectId;
  batchNumber: string;
  batchSource: 'harvest' | 'purchase' | 'adjustment';
  harvestPlanId?: Types.ObjectId;
  totalQuantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  soldQuantity: number;
  damagedQuantity: number;
  wastageQuantity: number;
  sellingUnit: string;
  harvestDate: Date;
  expiryDate?: Date;
  notes?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const inventoryBatchSchema = new Schema<IInventoryBatch>(
  {
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    listingId: {
      type: Schema.Types.ObjectId,
      ref: 'ProduceListing',
      required: true,
      index: true,
    },
    batchNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    batchSource: {
      type: String,
      enum: ['harvest', 'purchase', 'adjustment'],
      required: true,
    },
    harvestPlanId: {
      type: Schema.Types.ObjectId,
      ref: 'HarvestPlan',
      optional: true,
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: 1,
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    reservedQuantity: {
      type: Number,
      default: 0,
    },
    soldQuantity: {
      type: Number,
      default: 0,
    },
    damagedQuantity: {
      type: Number,
      default: 0,
    },
    wastageQuantity: {
      type: Number,
      default: 0,
    },
    sellingUnit: {
      type: String,
      required: true,
    },
    harvestDate: {
      type: Date,
      required: true,
    },
    expiryDate: {
      type: Date,
      optional: true,
    },
    notes: {
      type: String,
      maxlength: 500,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

inventoryBatchSchema.index({ farmerId: 1 });
inventoryBatchSchema.index({ listingId: 1 });
inventoryBatchSchema.index({ batchNumber: 1 }, { unique: true });

export const InventoryBatch = models.InventoryBatch || model<IInventoryBatch>(
  'InventoryBatch',
  inventoryBatchSchema
);
