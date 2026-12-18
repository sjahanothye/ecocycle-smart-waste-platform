import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth.js';
import { uploadImageMiddleware } from '../middleware/upload.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const ALLOWED_FOLDERS = new Set([
  'categories',
  'profiles',
  'waste',
  'proofs',
  'general',
]);

router.post(
  '/image',
  authenticateJWT,
  uploadImageMiddleware.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'Please provide an image file under the "image" field.',
      });
      return;
    }

    const requestedFolder = String(req.body.folder || 'general').toLowerCase();
    const folder = ALLOWED_FOLDERS.has(requestedFolder)
      ? requestedFolder
      : 'general';

    const result = await uploadBufferToCloudinary(req.file.buffer, folder);

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      data: result,
    });
  })
);

export default router;
