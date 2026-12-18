import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { CollectionRequest } from '../models/CollectionRequest.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification, notifyAllAdmins } from '../utils/notification.js';

const router = Router();

router.use(authenticateJWT, requireRole('operator'));

const scheduleSchema = z.object({
  scheduledPickupDate: z.string().min(1, 'Confirmed pickup date is required'),
  scheduledTimeSlot: z.string().trim().min(2, 'Pickup time slot is required'),
});

const collectSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        actualWeightKg: z.number().min(0, 'Actual weight cannot be negative'),
      })
    )
    .min(1, 'Provide actual weight for waste items'),
  collectionProofImage: z
    .string()
    .trim()
    .url('Invalid proof image URL')
    .or(z.literal(''))
    .optional()
    .default(''),
  collectionNotes: z.string().trim().max(500).optional().default(''),
  collectedAt: z.string().optional(),
});

const recyclingSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        recyclableWeightKg: z
          .number()
          .min(0, 'Recyclable weight cannot be negative'),
        nonRecyclableWeightKg: z
          .number()
          .min(0, 'Non-recyclable weight cannot be negative'),
        recyclingCenterId: z.string().optional().default(''),
        processingNotes: z.string().trim().max(500).optional().default(''),
      })
    )
    .min(1, 'Provide recycling details for at least one category'),
});

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);

    const [statusAgg, weightAgg, categoryAgg, monthlyAgg] = await Promise.all([
      CollectionRequest.aggregate([
        { $match: { assignedOperatorId: operatorId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      CollectionRequest.aggregate([
        {
          $match: {
            assignedOperatorId: operatorId,
            status: { $in: ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'] },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: null,
            totalCollectedWeightKg: { $sum: '$items.actualWeightKg' },
            totalRecycledWeightKg: { $sum: '$items.recyclableWeightKg' },
          },
        },
      ]),
      CollectionRequest.aggregate([
        {
          $match: {
            assignedOperatorId: operatorId,
            status: { $in: ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'] },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.categoryName',
            totalWeightKg: { $sum: '$items.actualWeightKg' },
          },
        },
        {
          $project: {
            _id: 0,
            category: '$_id',
            totalWeightKg: { $round: ['$totalWeightKg', 2] },
          },
        },
        { $sort: { totalWeightKg: -1 } },
      ]),
      CollectionRequest.aggregate([
        { $match: { assignedOperatorId: operatorId } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m', date: '$createdAt' },
            },
            assignedCount: { $sum: 1 },
            completedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            month: '$_id',
            assignedCount: 1,
            completedCount: 1,
          },
        },
      ]),
    ]);

    const statusMap: Record<string, number> = {};
    let totalAssigned = 0;
    for (const row of statusAgg) {
      statusMap[row._id] = row.count;
      totalAssigned += row.count;
    }

    res.json({
      success: true,
      data: {
        summary: {
          totalAssigned,
          newAssigned: statusMap.APPROVED || 0,
          scheduledPickups: statusMap.SCHEDULED || 0,
          collectedRequests:
            (statusMap.COLLECTED || 0) +
            (statusMap.AWAITING_PAYMENT || 0) +
            (statusMap.PAID || 0),
          completedRequests: statusMap.COMPLETED || 0,
          totalCollectedWeightKg: Number(
            (weightAgg[0]?.totalCollectedWeightKg || 0).toFixed(2)
          ),
          totalRecycledWeightKg: Number(
            (weightAgg[0]?.totalRecycledWeightKg || 0).toFixed(2)
          ),
        },
        charts: {
          collectionStats: monthlyAgg,
          categoryDistribution: categoryAgg,
        },
      },
    });
  })
);

router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const sortBy =
      req.query.sortBy === 'preferredPickupDate'
        ? 'preferredPickupDate'
        : 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const filter: Record<string, unknown> = { assignedOperatorId: operatorId };
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { requestNumber: { $regex: search, $options: 'i' } },
        { 'customerInfo.name': { $regex: search, $options: 'i' } },
        { cityOrArea: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      CollectionRequest.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CollectionRequest.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  })
);

router.get(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: operatorId,
    }).lean();

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Assigned collection request not found',
      });
      return;
    }

    res.json({ success: true, data: request });
  })
);

router.patch(
  '/requests/:id/schedule',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);
    const parsed = scheduleSchema.parse(req.body);

    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: operatorId,
    });

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Assigned collection request not found',
      });
      return;
    }

    if (!['APPROVED', 'SCHEDULED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Pickup cannot be scheduled when request status is ${request.status}.`,
      });
      return;
    }

    const scheduledDate = new Date(parsed.scheduledPickupDate);
    if (Number.isNaN(scheduledDate.getTime())) {
      res.status(400).json({
        success: false,
        message: 'Invalid scheduled pickup date',
      });
      return;
    }

    request.scheduledPickupDate = scheduledDate;
    request.scheduledTimeSlot = parsed.scheduledTimeSlot;
    request.status = 'SCHEDULED';
    await request.save();

    await createNotification({
      userId: request.customerId,
      title: 'Pickup Scheduled',
      message: `Your request ${request.requestNumber} is scheduled for ${scheduledDate.toLocaleDateString()} (${parsed.scheduledTimeSlot}).`,
      type: 'PICKUP_SCHEDULED',
      relatedRequestId: request._id,
      relatedRequestNumber: request.requestNumber,
    });

    res.json({
      success: true,
      message: 'Pickup schedule confirmed successfully.',
      data: request,
    });
  })
);

router.patch(
  '/requests/:id/collect',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);
    const parsed = collectSchema.parse(req.body);

    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: operatorId,
    });

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Assigned collection request not found',
      });
      return;
    }

    if (!['SCHEDULED', 'COLLECTED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot record collection when request status is ${request.status}.`,
      });
      return;
    }

    const weightMap = new Map(
      parsed.items.map((i) => [i.itemId, i.actualWeightKg])
    );

    let totalActualWeight = 0;
    let computedFinalFee = 0;

    for (const item of request.items) {
      const idStr = (item as unknown as { _id: mongoose.Types.ObjectId })._id.toString();
      if (!weightMap.has(idStr)) {
        res.status(400).json({
          success: false,
          message: `Actual weight is required for category "${item.categoryName}".`,
        });
        return;
      }
      const actual = Number(weightMap.get(idStr)!.toFixed(2));
      item.actualWeightKg = actual;
      totalActualWeight += actual;
      computedFinalFee += actual * item.unitPricePerKg;
    }

    if (totalActualWeight <= 0) {
      res.status(400).json({
        success: false,
        message: 'Total actual collected weight must be greater than 0 kg.',
      });
      return;
    }

    request.finalTotalFee = Number(computedFinalFee.toFixed(2));
    request.collectionProofImage =
      parsed.collectionProofImage ?? request.collectionProofImage;
    request.collectionNotes = parsed.collectionNotes ?? request.collectionNotes;
    request.collectedAt = parsed.collectedAt
      ? new Date(parsed.collectedAt)
      : new Date();
    request.status = 'COLLECTED';
    await request.save();

    await createNotification({
      userId: request.customerId,
      title: 'Waste Collected',
      message: `Waste for request ${request.requestNumber} has been collected (${totalActualWeight.toFixed(2)} kg).`,
      type: 'WASTE_COLLECTED',
      relatedRequestId: request._id,
      relatedRequestNumber: request.requestNumber,
    });

    res.json({
      success: true,
      message:
        'Waste collection recorded. Confirm final fee to notify customer for payment.',
      data: request,
    });
  })
);

router.patch(
  '/requests/:id/confirm-fee',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: operatorId,
    });

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Assigned collection request not found',
      });
      return;
    }

    if (request.status !== 'COLLECTED') {
      res.status(400).json({
        success: false,
        message: `Final fee can only be confirmed when status is COLLECTED (current: ${request.status}).`,
      });
      return;
    }

    // Recompute strictly on backend from actualWeightKg * saved unitPricePerKg
    let finalTotalFee = 0;
    for (const item of request.items) {
      finalTotalFee += item.actualWeightKg * item.unitPricePerKg;
    }
    request.finalTotalFee = Number(finalTotalFee.toFixed(2));
    request.finalFeeConfirmedAt = new Date();
    request.status = 'AWAITING_PAYMENT';
    await request.save();

    await createNotification({
      userId: request.customerId,
      title: 'Final Fee Ready for Payment',
      message: `Final collection fee for ${request.requestNumber} is $${request.finalTotalFee.toFixed(2)}. Please complete payment.`,
      type: 'AWAITING_PAYMENT',
      relatedRequestId: request._id,
      relatedRequestNumber: request.requestNumber,
    });

    res.json({
      success: true,
      message: 'Final fee confirmed and sent to customer for payment.',
      data: request,
    });
  })
);

router.patch(
  '/requests/:id/recycling',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);
    const parsed = recyclingSchema.parse(req.body);

    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: operatorId,
    });

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Assigned collection request not found',
      });
      return;
    }

    if (request.status !== 'PAID' || request.paymentStatus !== 'PAID') {
      res.status(400).json({
        success: false,
        message:
          'Waste sorting and recycling can only be recorded after payment is completed (status: PAID).',
      });
      return;
    }

    const centerIds = [
      ...new Set(
        parsed.items
          .map((i) => i.recyclingCenterId)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    const centerMap = new Map<string, { _id: mongoose.Types.ObjectId; name: string }>();
    if (centerIds.length > 0) {
      const centers = await RecyclingCenter.find({
        _id: { $in: centerIds },
        isActive: true,
      });
      if (centers.length !== centerIds.length) {
        res.status(400).json({
          success: false,
          message: 'One or more selected recycling centers are invalid or inactive.',
        });
        return;
      }
      for (const c of centers) {
        centerMap.set(c._id.toString(), { _id: c._id, name: c.name });
      }
    }

    const inputMap = new Map(parsed.items.map((i) => [i.itemId, i]));

    for (const item of request.items) {
      const idStr = (item as unknown as { _id: mongoose.Types.ObjectId })._id.toString();
      const input = inputMap.get(idStr);
      if (!input) continue;

      const sum = Number(
        (input.recyclableWeightKg + input.nonRecyclableWeightKg).toFixed(2)
      );
      const actual = Number(item.actualWeightKg.toFixed(2));

      if (Math.abs(sum - actual) > 0.01) {
        res.status(400).json({
          success: false,
          message: `For "${item.categoryName}", Recyclable (${input.recyclableWeightKg} kg) + Non-Recyclable (${input.nonRecyclableWeightKg} kg) must equal Actual Collected Weight (${actual} kg).`,
        });
        return;
      }

      item.recyclableWeightKg = Number(input.recyclableWeightKg.toFixed(2));
      item.nonRecyclableWeightKg = Number(input.nonRecyclableWeightKg.toFixed(2));
      item.processingNotes = input.processingNotes || '';
      item.processingStatus = 'PROCESSED';
      item.processedAt = new Date();

      if (input.recyclingCenterId && centerMap.has(input.recyclingCenterId)) {
        const center = centerMap.get(input.recyclingCenterId)!;
        item.recyclingCenterId = center._id;
        item.recyclingCenterName = center.name;
      } else {
        item.recyclingCenterId = undefined;
        item.recyclingCenterName = '';
      }
    }

    await request.save();

    res.json({
      success: true,
      message: 'Recycling records saved successfully.',
      data: request,
    });
  })
);

router.patch(
  '/requests/:id/complete',
  asyncHandler(async (req, res) => {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: operatorId,
    });

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Assigned collection request not found',
      });
      return;
    }

    if (request.status !== 'PAID' || request.paymentStatus !== 'PAID') {
      res.status(400).json({
        success: false,
        message: 'Only PAID requests can be marked as COMPLETED.',
      });
      return;
    }

    const allProcessed = request.items.every(
      (item) => item.processingStatus === 'PROCESSED'
    );
    if (!allProcessed) {
      res.status(400).json({
        success: false,
        message:
          'All waste categories in this request must be marked PROCESSED before completing.',
      });
      return;
    }

    request.status = 'COMPLETED';
    request.completedAt = new Date();
    await request.save();

    await Promise.all([
      createNotification({
        userId: request.customerId,
        title: 'Recycling Completed',
        message: `Waste from request ${request.requestNumber} has been sorted and recycled. Thank you for contributing!`,
        type: 'RECYCLING_COMPLETED',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      }),
      notifyAllAdmins({
        title: 'Collection Request Completed',
        message: `Operator ${req.user!.name} completed recycling for request ${request.requestNumber}.`,
        type: 'RECYCLING_COMPLETED',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      }),
    ]);

    res.json({
      success: true,
      message: 'Collection request marked as COMPLETED.',
      data: request,
    });
  })
);

export default router;
