import { Schema, model, models, Document, Types } from 'mongoose';

export interface IStockMovement extends Document {
  farmerId: Types.ObjectId;
  listingId: Types.ObjectId;
  batchId?: Types.ObjectId;
  movementType: 'harvest_in' | 'adjustment_in' | 'reserved' | 'reservation_released' | 'sold' | 'damaged' | 'wastage' | 'adjustment_out';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  referenceType: 'order' | 'request' | 'manual' | 'harvest' | 'system';
  referenceId?: Types.ObjectId;
  performedBy: Types.ObjectId;
  performedByRole: string;
  notes?: string;
  createdAt: Date;
}

const stockMovementSchema = new Schema<IStockMovement>(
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
    batchId: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryBatch',
      optional: true,
    },
    movementType: {
      type: String,
      enum: ['harvest_in', 'adjustment_in', 'reserved', 'reservation_released', 'sold', 'damaged', 'wastage', 'adjustment_out'],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    previousQuantity: {
      type: Number,
      required: true,
    },
    newQuantity: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      maxlength: 300,
    },
    referenceType: {
      type: String,
      enum: ['order', 'request', 'manual', 'harvest', 'system'],
      required: true,
    },
    referenceId: {
      type: Schema.Types.ObjectId,
      optional: true,
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    performedByRole: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: false,
  }
);

stockMovementSchema.index({ farmerId: 1 });
stockMovementSchema.index({ listingId: 1 });
stockMovementSchema.index({ createdAt: -1 });

export const StockMovement = models.StockMovement || model<IStockMovement>(
  'StockMovement',
  stockMovementSchema
);
