import { Schema, model, models, Document, Types } from 'mongoose';

export type ExpenseCategory = 'seeds' | 'fertilizer' | 'pesticide' | 'labor' | 'irrigation' | 'transport' | 'equipment' | 'storage' | 'packaging' | 'other';

export interface IExpense extends Document {
  farmerId: Types.ObjectId;
  listingId?: Types.ObjectId;
  expenseCategory: ExpenseCategory;
  description: string;
  amount: number;
  currency: string;
  expenseDate: Date;
  relatedHarvestPlan?: Types.ObjectId;
  receiptUrl?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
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
      index: true,
      default: undefined,
    },
    expenseCategory: {
      type: String,
      enum: ['seeds', 'fertilizer', 'pesticide', 'labor', 'irrigation', 'transport', 'equipment', 'storage', 'packaging', 'other'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 300,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    expenseDate: {
      type: Date,
      required: true,
    },
    relatedHarvestPlan: {
      type: Schema.Types.ObjectId,
      ref: 'HarvestPlan',
      default: undefined,
    },
    receiptUrl: {
      type: String,
      default: undefined,
    },
    notes: {
      type: String,
      maxlength: 300,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

// Index on farmerId and expenseDate descending
expenseSchema.index({ farmerId: 1, expenseDate: -1 });

export const Expense = models.Expense || model<IExpense>('Expense', expenseSchema);

export default Expense;
