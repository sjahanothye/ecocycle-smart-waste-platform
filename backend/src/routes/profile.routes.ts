import { Router } from 'express';
import { z } from 'zod';
import { authenticateJWT } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticateJWT);

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().trim().max(30).optional().default(''),
  image: z.string().trim().url('Invalid image URL').or(z.literal('')).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user!.id).select('-__v').lean();
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }
    res.json({
      success: true,
      data: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        image: user.image || '',
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  })
);

router.patch(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = updateProfileSchema.parse(req.body);
    const updated = await User.findByIdAndUpdate(
      req.user!.id,
      {
        $set: {
          name: parsed.name,
          phone: parsed.phone ?? '',
          ...(parsed.image !== undefined ? { image: parsed.image } : {}),
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: updated._id.toString(),
        name: updated.name,
        email: updated.email,
        phone: updated.phone || '',
        image: updated.image || '',
        role: updated.role,
        isActive: updated.isActive,
      },
    });
  })
);

export default router;
