import mongoose, { Schema, Document } from 'mongoose';

export type NotificationType =
  | 'REQUEST_CREATED'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED'
  | 'PICKUP_SCHEDULED'
  | 'WASTE_COLLECTED'
  | 'AWAITING_PAYMENT'
  | 'PAYMENT_COMPLETED'
  | 'RECYCLING_COMPLETED'
  | 'REQUEST_CANCELLED'
  | 'GENERAL';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  relatedRequestId?: mongoose.Types.ObjectId;
  relatedRequestNumber?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: [
        'REQUEST_CREATED',
        'REQUEST_APPROVED',
        'REQUEST_REJECTED',
        'PICKUP_SCHEDULED',
        'WASTE_COLLECTED',
        'AWAITING_PAYMENT',
        'PAYMENT_COMPLETED',
        'RECYCLING_COMPLETED',
        'REQUEST_CANCELLED',
        'GENERAL',
      ],
      default: 'GENERAL',
    },
    relatedRequestId: {
      type: Schema.Types.ObjectId,
      ref: 'CollectionRequest',
    },
    relatedRequestNumber: String,
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

export const Notification: mongoose.Model<INotification> =
  (mongoose.models.Notification as mongoose.Model<INotification>) ||
  mongoose.model<INotification>('Notification', notificationSchema);
