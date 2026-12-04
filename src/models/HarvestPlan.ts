import { Schema, model, models, Document, Types } from 'mongoose';

export interface IHarvestPlan extends Document {
  farmerId: Types.ObjectId;
  farmId?: Types.ObjectId;
  listingId?: Types.ObjectId;
  cropName: string;
  cropVariety?: string;
  categoryId?: Types.ObjectId;
  plannedHarvestDate: Date;
  actualHarvestDate?: Date;
  estimatedQuantity: number;
  actualQuantity?: number;
  sellingUnit: string;
  status: 'planned' | 'in_progress' | 'harvested' | 'cancelled' | 'delayed';
  delayReason?: string;
  harvestNotes?: string;
  weatherConditions?: string;
  fieldLocation?: string;
  hasBeenConvertedToInventory: boolean;
  convertedBatchId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const harvestPlanSchema = new Schema<IHarvestPlan>(
  {
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    farmId: {
      type: Schema.Types.ObjectId,
      ref: 'Farm',
      optional: true,
    },
    listingId: {
      type: Schema.Types.ObjectId,
      ref: 'ProduceListing',
      optional: true,
    },
    cropName: {
      type: String,
      required: true,
      maxlength: 150,
    },
    cropVariety: {
      type: String,
      maxlength: 100,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      optional: true,
    },
    plannedHarvestDate: {
      type: Date,
      required: true,
    },
    actualHarvestDate: {
      type: Date,
      optional: true,
    },
    estimatedQuantity: {
      type: Number,
      required: true,
      min: 1,
    },
    actualQuantity: {
      type: Number,
      optional: true,
    },
    sellingUnit: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'harvested', 'cancelled', 'delayed'],
      default: 'planned',
    },
    delayReason: {
      type: String,
      optional: true,
    },
    harvestNotes: {
      type: String,
      maxlength: 500,
    },
    weatherConditions: {
      type: String,
      optional: true,
    },
    fieldLocation: {
      type: String,
      optional: true,
    },
    hasBeenConvertedToInventory: {
      type: Boolean,
      default: false,
    },
    convertedBatchId: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryBatch',
      optional: true,
    },
  },
  {
    timestamps: true,
  }
);

harvestPlanSchema.index({ farmerId: 1 });
harvestPlanSchema.index({ plannedHarvestDate: 1 });

export const HarvestPlan = models.HarvestPlan || model<IHarvestPlan>(
  'HarvestPlan',
  harvestPlanSchema
);
