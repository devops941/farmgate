import { Schema, model, models, Document, Types } from 'mongoose';

export type ConversationType = 'order' | 'general' | 'bulk_enquiry';

export interface IUnreadCount {
  userId: Types.ObjectId;
  count: number;
}

export interface IConversation extends Document {
  participants: Types.ObjectId[];
  orderId?: Types.ObjectId;
  lastMessage?: string;
  lastMessageAt?: Date;
  lastMessageBy?: Types.ObjectId;
  unreadCounts: IUnreadCount[];
  isActive: boolean;
  conversationType: ConversationType;
  createdAt: Date;
  updatedAt: Date;
}

const unreadCountSchema = new Schema<IUnreadCount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    count: {
      type: Number,
      default: 0,
      min: [0, 'Unread count cannot be negative'],
    },
  },
  { _id: false }
);

const conversationSchema = new Schema<IConversation>(
  {
    participants: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      required: [true, 'Participants are required'],
      validate: {
        validator: (v: Types.ObjectId[]) => v.length === 2,
        message: 'Conversation must have exactly 2 participants',
      },
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      index: true,
    },
    lastMessage: {
      type: String,
      maxlength: [200, 'Last message cannot exceed 200 characters'],
    },
    lastMessageAt: {
      type: Date,
    },
    lastMessageBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    unreadCounts: {
      type: [unreadCountSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    conversationType: {
      type: String,
      enum: ['order', 'general', 'bulk_enquiry'],
      default: 'general',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index on participants array
conversationSchema.index({ participants: 1 });

export const Conversation = models.Conversation || model<IConversation>('Conversation', conversationSchema);
