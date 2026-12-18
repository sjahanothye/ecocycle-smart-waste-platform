import { Router } from 'express';
import { WasteCategory } from '../models/WasteCategory.js';
import { ServiceArea } from '../models/ServiceArea.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';
import { CollectionRequest } from '../models/CollectionRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await WasteCategory.find({ isActive: true }).sort({
      name: 1,
    });
    res.json({ success: true, data: categories });
  })
);

router.get(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const category = await WasteCategory.findOne({
      _id: req.params.id,
      isActive: true,
    });
    if (!category) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }
    res.json({ success: true, data: category });
  })
);

router.get(
  '/areas',
  asyncHandler(async (_req, res) => {
    const areas = await ServiceArea.find({ isActive: true }).sort({
      city: 1,
      name: 1,
    });
    res.json({ success: true, data: areas });
  })
);

router.get(
  '/recycling-centers',
  asyncHandler(async (_req, res) => {
    const centers = await RecyclingCenter.find({ isActive: true }).sort({
      name: 1,
    });
    res.json({ success: true, data: centers });
  })
);

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [activeCategories, activeAreas, completedAgg] = await Promise.all([
      WasteCategory.countDocuments({ isActive: true }),
      ServiceArea.countDocuments({ isActive: true }),
      CollectionRequest.aggregate([
        { $match: { status: 'COMPLETED' } },
        { $unwind: '$items' },
        {
          $group: {
            _id: null,
            totalCollectedKg: { $sum: '$items.actualWeightKg' },
            totalRecycledKg: { $sum: '$items.recyclableWeightKg' },
            completedRequestIds: { $addToSet: '$_id' },
          },
        },
        {
          $project: {
            _id: 0,
            totalCollectedKg: { $round: ['$totalCollectedKg', 2] },
            totalRecycledKg: { $round: ['$totalRecycledKg', 2] },
            completedRequests: { $size: '$completedRequestIds' },
          },
        },
      ]),
    ]);

    const agg = completedAgg[0] || {
      totalCollectedKg: 0,
      totalRecycledKg: 0,
      completedRequests: 0,
    };

    res.json({
      success: true,
      data: {
        activeCategories,
        activeAreas,
        ...agg,
      },
    });
  })
);

export default router;
