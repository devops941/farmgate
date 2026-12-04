import { Schema, model, models, Document, Types } from 'mongoose';

export type NotificationType =
  | 'order_update'
  | 'new_request'
  | 'stock_alert'
  | 'price_change'
  | 'new_listing'
  | 'review'
  | 'message'
  | 'support_reply'
  | 'system'
  | 'verification_update'
  | 'harvest_reminder';

export type NotificationPriority = 'low' | 'medium' | 'high';

export interface INotification extends Document {
  userId: Types.ObjectId;
  notificationType: NotificationType;
  title: string;
  message: string;
  referenceType?: string;
  referenceId?: Types.ObjectId;
  actionUrl?: string;
  isRead: boolean;
  readAt?: Date;
  priority: NotificationPriority;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    notificationType: {
      type: String,
      enum: [
        'order_update',
        'new_request',
        'stock_alert',
        'price_change',
        'new_listing',
        'review',
        'message',
        'support_reply',
        'system',
        'verification_update',
        'harvest_reminder',
      ],
      required: [true, 'Notification type is required'],
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
    referenceType: {
      type: String,
    },
    referenceId: {
      type: Schema.Types.ObjectId,
    },
    actionUrl: {
      type: String,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
  },
  {
    timestamps: true,
  }
);

// Index on userId and isRead
notificationSchema.index({ userId: 1, isRead: 1 });

// Index on userId and createdAt in descending order
notificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification = models.Notification || model<INotification>('Notification', notificationSchema);
