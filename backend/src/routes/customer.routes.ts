import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { CollectionRequest } from '../models/CollectionRequest.js';
import { WasteCategory } from '../models/WasteCategory.js';
import { ServiceArea } from '../models/ServiceArea.js';
import { Payment } from '../models/Payment.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueRequestNumber } from '../utils/requestNumber.js';
import { createNotification, notifyAllAdmins } from '../utils/notification.js';

const router = Router();

router.use(authenticateJWT, requireRole('customer'));

const createRequestSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: z.string().min(1, 'Category is required'),
        estimatedWeightKg: z
          .number()
          .positive('Estimated weight must be greater than 0')
          .max(10000, 'Estimated weight is too large'),
        description: z.string().trim().max(500).optional().default(''),
        wasteImage: z
          .string()
          .trim()
          .url('Invalid image URL')
          .or(z.literal(''))
          .optional()
          .default(''),
      })
    )
    .min(1, 'Select at least one waste category'),
  pickupAddress: z
    .string()
    .trim()
    .min(5, 'Pickup address must be at least 5 characters')
    .max(300),
  serviceAreaId: z.string().min(1, 'Service area is required'),
  preferredPickupDate: z.string().min(1, 'Preferred pickup date is required'),
  preferredTimeSlot: z
    .string()
    .trim()
    .min(2, 'Preferred time slot is required')
    .max(100),
  additionalInstructions: z.string().trim().max(500).optional().default(''),
});

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const customerId = new mongoose.Types.ObjectId(req.user!.id);

    const [
      statusCountsAgg,
      wasteAgg,
      paidAgg,
      recentRequests,
    ] = await Promise.all([
      CollectionRequest.aggregate([
        { $match: { customerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      CollectionRequest.aggregate([
        {
          $match: {
            customerId,
            status: { $in: ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'] },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: null,
            totalWasteCollectedKg: { $sum: '$items.actualWeightKg' },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { customerId, status: 'PAID' } },
        { $group: { _id: null, totalAmountPaid: { $sum: '$amount' } } },
      ]),
      CollectionRequest.find({ customerId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const statusMap: Record<string, number> = {};
    let totalRequests = 0;
    for (const row of statusCountsAgg) {
      statusMap[row._id] = row.count;
      totalRequests += row.count;
    }

    const pendingRequests =
      (statusMap.REQUESTED || 0) + (statusMap.APPROVED || 0);
    const scheduledPickups = statusMap.SCHEDULED || 0;
    const completedCollections = statusMap.COMPLETED || 0;
    const totalWasteCollectedKg = Number(
      (wasteAgg[0]?.totalWasteCollectedKg || 0).toFixed(2)
    );
    const totalAmountPaid = Number(
      (paidAgg[0]?.totalAmountPaid || 0).toFixed(2)
    );

    res.json({
      success: true,
      data: {
        summary: {
          totalRequests,
          pendingRequests,
          scheduledPickups,
          completedCollections,
          totalWasteCollectedKg,
          totalAmountPaid,
        },
        statusOverview: Object.entries(statusMap).map(([status, count]) => ({
          status,
          count,
        })),
        recentRequests,
      },
    });
  })
);

router.post(
  '/requests',
  asyncHandler(async (req, res) => {
    const parsed = createRequestSchema.parse(req.body);

    const area = await ServiceArea.findOne({
      _id: parsed.serviceAreaId,
      isActive: true,
    });
    if (!area) {
      res.status(400).json({
        success: false,
        message: 'Selected service area is invalid or currently inactive.',
      });
      return;
    }

    const preferredDate = new Date(parsed.preferredPickupDate);
    if (Number.isNaN(preferredDate.getTime())) {
      res.status(400).json({
        success: false,
        message: 'Invalid preferred pickup date.',
      });
      return;
    }

    const uniqueCategoryIds = [
      ...new Set(parsed.items.map((item) => item.categoryId)),
    ];
    if (uniqueCategoryIds.length !== parsed.items.length) {
      res.status(400).json({
        success: false,
        message: 'Duplicate waste categories are not allowed in one request.',
      });
      return;
    }

    const categories = await WasteCategory.find({
      _id: { $in: uniqueCategoryIds },
      isActive: true,
    });
    if (categories.length !== uniqueCategoryIds.length) {
      res.status(400).json({
        success: false,
        message:
          'One or more selected waste categories are invalid or inactive.',
      });
      return;
    }

    const categoryMap = new Map(categories.map((c) => [c._id.toString(), c]));
    let estimatedTotalFee = 0;

    const snapshotItems = parsed.items.map((item) => {
      const cat = categoryMap.get(item.categoryId)!;
      const itemEstimated = item.estimatedWeightKg * cat.pricePerKg;
      estimatedTotalFee += itemEstimated;
      return {
        categoryId: cat._id,
        categoryName: cat.name,
        unitPricePerKg: cat.pricePerKg,
        estimatedWeightKg: Number(item.estimatedWeightKg.toFixed(2)),
        description: item.description || '',
        wasteImage: item.wasteImage || '',
        actualWeightKg: 0,
        recyclableWeightKg: 0,
        nonRecyclableWeightKg: 0,
        processingStatus: 'PENDING' as const,
      };
    });

    estimatedTotalFee = Number(estimatedTotalFee.toFixed(2));
    const requestNumber = await generateUniqueRequestNumber();

    const created = await CollectionRequest.create({
      requestNumber,
      customerId: new mongoose.Types.ObjectId(req.user!.id),
      customerInfo: {
        name: req.user!.name,
        email: req.user!.email,
        phone: req.user!.phone || '',
      },
      items: snapshotItems,
      pickupAddress: parsed.pickupAddress,
      serviceAreaId: area._id,
      cityOrArea: `${area.name}, ${area.city}`,
      preferredPickupDate: preferredDate,
      preferredTimeSlot: parsed.preferredTimeSlot,
      additionalInstructions: parsed.additionalInstructions || '',
      estimatedTotalFee,
      status: 'REQUESTED',
      paymentStatus: 'UNPAID',
    });

    await notifyAllAdmins({
      title: 'New Collection Request',
      message: `${req.user!.name} submitted request ${requestNumber} (${area.name}, ${area.city}).`,
      type: 'REQUEST_CREATED',
      relatedRequestId: created._id,
      relatedRequestNumber: requestNumber,
    });

    res.status(201).json({
      success: true,
      message: 'Waste collection request submitted successfully.',
      data: created,
    });
  })
);

router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const customerId = new mongoose.Types.ObjectId(req.user!.id);
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const sortBy =
      req.query.sortBy === 'preferredPickupDate'
        ? 'preferredPickupDate'
        : 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const filter: Record<string, unknown> = { customerId };
    if (search) {
      filter.requestNumber = { $regex: search, $options: 'i' };
    }
    if (status && status !== 'ALL') {
      filter.status = status;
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
    const customerId = new mongoose.Types.ObjectId(req.user!.id);
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      customerId,
    }).lean();

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Collection request not found',
      });
      return;
    }

    const payments = await Payment.find({
      requestId: request._id,
      customerId,
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: {
        request,
        payments,
      },
    });
  })
);

router.patch(
  '/requests/:id/cancel',
  asyncHandler(async (req, res) => {
    const customerId = new mongoose.Types.ObjectId(req.user!.id);
    const reason = String(req.body?.reason || '').trim();

    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      customerId,
    });

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Collection request not found',
      });
      return;
    }

    if (!['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot cancel request once status is ${request.status}.`,
      });
      return;
    }

    request.status = 'CANCELLED';
    request.cancelledAt = new Date();
    request.cancelledByRole = 'customer';
    request.cancellationReason = reason || 'Cancelled by customer';
    await request.save();

    await notifyAllAdmins({
      title: 'Request Cancelled by Customer',
      message: `Request ${request.requestNumber} was cancelled by ${req.user!.name}.`,
      type: 'REQUEST_CANCELLED',
      relatedRequestId: request._id,
      relatedRequestNumber: request.requestNumber,
    });

    if (request.assignedOperatorId) {
      await createNotification({
        userId: request.assignedOperatorId,
        title: 'Assigned Pickup Cancelled',
        message: `Customer cancelled request ${request.requestNumber}.`,
        type: 'REQUEST_CANCELLED',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      });
    }

    res.json({
      success: true,
      message: 'Collection request cancelled successfully.',
      data: request,
    });
  })
);

router.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const customerId = new mongoose.Types.ObjectId(req.user!.id);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const status = String(req.query.status || '').trim();
    const search = String(req.query.search || '').trim();

    const filter: Record<string, unknown> = { customerId };
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { requestNumber: { $regex: search, $options: 'i' } },
        { transactionId: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Payment.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Payment.countDocuments(filter),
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

export default router;
