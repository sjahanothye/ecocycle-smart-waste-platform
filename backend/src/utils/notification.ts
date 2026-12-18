import mongoose from 'mongoose';
import { Notification, type NotificationType } from '../models/Notification.js';
import { User } from '../models/User.js';

interface CreateNotificationInput {
  userId: string | mongoose.Types.ObjectId;
  title: string;
  message: string;
  type?: NotificationType;
  relatedRequestId?: string | mongoose.Types.ObjectId;
  relatedRequestNumber?: string;
}

export async function createNotification(input: CreateNotificationInput) {
  try {
    await Notification.create({
      userId: new mongoose.Types.ObjectId(input.userId),
      title: input.title,
      message: input.message,
      type: input.type || 'GENERAL',
      relatedRequestId: input.relatedRequestId
        ? new mongoose.Types.ObjectId(input.relatedRequestId)
        : undefined,
      relatedRequestNumber: input.relatedRequestNumber,
    });
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}

export async function notifyAllAdmins(
  input: Omit<CreateNotificationInput, 'userId'>
) {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select(
      '_id'
    );
    if (!admins.length) return;
    await Notification.insertMany(
      admins.map((admin) => ({
        userId: admin._id,
        title: input.title,
        message: input.message,
        type: input.type || 'GENERAL',
        relatedRequestId: input.relatedRequestId
          ? new mongoose.Types.ObjectId(input.relatedRequestId)
          : undefined,
        relatedRequestNumber: input.relatedRequestNumber,
      }))
    );
  } catch (err) {
    console.error('Failed to notify admins:', err);
  }
}
