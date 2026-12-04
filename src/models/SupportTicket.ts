import mongoose, { Document, ObjectId, Schema } from 'mongoose';

export interface ITicketResponse {
  responderId: ObjectId;
  responderRole: string;
  message: string;
  isInternal: boolean;
  attachments?: string[];
  createdAt: Date;
}

export interface ISupportTicket extends Document {
  ticketNumber: string;
  createdBy: ObjectId;
  createdByRole: string;
  assignedTo?: ObjectId;
  subject: string;
  description: string;
  category: 'order_issue' | 'payment_issue' | 'listing_issue' | 'account_issue' | 'verification' | 'bulk_order' | 'technical' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'awaiting_response' | 'resolved' | 'closed';
  relatedOrderId?: ObjectId;
  relatedListingId?: ObjectId;
  attachments?: string[];
  responses: ITicketResponse[];
  resolvedAt?: Date;
  closedAt?: Date;
  resolutionNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ticketResponseSchema = new Schema<ITicketResponse>(
  {
    responderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    responderRole: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    isInternal: {
      type: Boolean,
      default: false,
    },
    attachments: {
      type: [String],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const supportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNumber: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    createdByRole: {
      type: String,
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    subject: {
      type: String,
      required: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['order_issue', 'payment_issue', 'listing_issue', 'account_issue', 'verification', 'bulk_order', 'technical', 'other'],
      required: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'awaiting_response', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    relatedOrderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
    },
    relatedListingId: {
      type: Schema.Types.ObjectId,
      ref: 'ProduceListing',
    },
    attachments: {
      type: [String],
      default: [],
    },
    responses: {
      type: [ticketResponseSchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
    resolutionNotes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient querying
supportTicketSchema.index({ createdBy: 1, status: 1 });
supportTicketSchema.index({ status: 1, priority: 1 });
supportTicketSchema.index({ createdAt: -1 });

export const SupportTicket =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>('SupportTicket', supportTicketSchema);
