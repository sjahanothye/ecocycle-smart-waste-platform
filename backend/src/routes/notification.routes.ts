import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticateJWT } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticateJWT);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = new mongoose.Types.ObjectId(req.user!.id);
    const limit = Math.min(Number(req.query.limit) || 30, 100);

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean(),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
      },
    });
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const userId = new mongoose.Types.ObjectId(req.user!.id);
    await Notification.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ success: true, message: 'All notifications marked as read' });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const userId = new mongoose.Types.ObjectId(req.user!.id);
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!updated) {
      res
        .status(404)
        .json({ success: false, message: 'Notification not found' });
      return;
    }
    res.json({ success: true, data: updated });
  })
);

export default router;
