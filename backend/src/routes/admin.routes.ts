import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { WasteCategory } from '../models/WasteCategory.js';
import { ServiceArea } from '../models/ServiceArea.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';
import { CollectionRequest } from '../models/CollectionRequest.js';
import { Payment } from '../models/Payment.js';
import { auth } from '../lib/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notification.js';

const router = Router();

router.use(authenticateJWT, requireRole('admin'));

/* ============================================================================
 * A. ADMIN OVERVIEW & CHALLENGE 3 AGGREGATIONS
 * ========================================================================== */
router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [
      totalCustomers,
      totalOperators,
      statusAgg,
      wasteTotalsAgg,
      revenueTotalsAgg,
      monthlyRequestsAgg,
      monthlyRevenueAgg,
      categoryDistributionAgg,
      areaStatsAgg,
      recyclingCenterAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'operator' }),
      CollectionRequest.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      CollectionRequest.aggregate([
        {
          $match: {
            status: { $in: ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'] },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: null,
            totalWasteCollectedKg: { $sum: '$items.actualWeightKg' },
            totalRecycledWasteKg: { $sum: '$items.recyclableWeightKg' },
            totalNonRecycledWasteKg: { $sum: '$items.nonRecyclableWeightKg' },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'PAID' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
      ]),
      CollectionRequest.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            requests: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            month: '$_id',
            requests: 1,
            completed: 1,
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'PAID', paidAt: { $ne: null } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
            revenue: { $sum: '$amount' },
            transactions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            month: '$_id',
            revenue: { $round: ['$revenue', 2] },
            transactions: 1,
          },
        },
      ]),
      CollectionRequest.aggregate([
        { $match: { status: { $nin: ['REJECTED', 'CANCELLED'] } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.categoryName',
            estimatedWeightKg: { $sum: '$items.estimatedWeightKg' },
            collectedWeightKg: { $sum: '$items.actualWeightKg' },
            recyclableWeightKg: { $sum: '$items.recyclableWeightKg' },
            requestCount: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            category: '$_id',
            estimatedWeightKg: { $round: ['$estimatedWeightKg', 2] },
            collectedWeightKg: { $round: ['$collectedWeightKg', 2] },
            recyclableWeightKg: { $round: ['$recyclableWeightKg', 2] },
            requestCount: 1,
          },
        },
        { $sort: { collectedWeightKg: -1, estimatedWeightKg: -1 } },
      ]),
      CollectionRequest.aggregate([
        { $match: { status: { $nin: ['REJECTED', 'CANCELLED'] } } },
        {
          $group: {
            _id: '$cityOrArea',
            totalRequests: { $sum: 1 },
            completedRequests: {
              $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
            },
            totalCollectedKg: { $sum: { $sum: '$items.actualWeightKg' } },
            totalRevenue: {
              $sum: {
                $cond: [
                  { $eq: ['$paymentStatus', 'PAID'] },
                  { $ifNull: ['$finalTotalFee', 0] },
                  0,
                ],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            area: '$_id',
            totalRequests: 1,
            completedRequests: 1,
            totalCollectedKg: { $round: ['$totalCollectedKg', 2] },
            totalRevenue: { $round: ['$totalRevenue', 2] },
          },
        },
        { $sort: { totalRequests: -1 } },
      ]),
      CollectionRequest.aggregate([
        { $unwind: '$items' },
        {
          $match: {
            'items.processingStatus': 'PROCESSED',
            'items.recyclingCenterName': { $nin: [null, ''] },
          },
        },
        {
          $group: {
            _id: '$items.recyclingCenterName',
            totalProcessedKg: { $sum: '$items.actualWeightKg' },
            recyclableKg: { $sum: '$items.recyclableWeightKg' },
            nonRecyclableKg: { $sum: '$items.nonRecyclableWeightKg' },
            batchesCount: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            centerName: '$_id',
            totalProcessedKg: { $round: ['$totalProcessedKg', 2] },
            recyclableKg: { $round: ['$recyclableKg', 2] },
            nonRecyclableKg: { $round: ['$nonRecyclableKg', 2] },
            batchesCount: 1,
          },
        },
        { $sort: { recyclableKg: -1 } },
      ]),
    ]);

    const statusMap: Record<string, number> = {};
    let totalRequests = 0;
    for (const row of statusAgg) {
      statusMap[row._id] = row.count;
      totalRequests += row.count;
    }

    const totalWasteCollectedKg = Number(
      (wasteTotalsAgg[0]?.totalWasteCollectedKg || 0).toFixed(2)
    );
    const totalRecycledWasteKg = Number(
      (wasteTotalsAgg[0]?.totalRecycledWasteKg || 0).toFixed(2)
    );
    const totalNonRecycledWasteKg = Number(
      (wasteTotalsAgg[0]?.totalNonRecycledWasteKg || 0).toFixed(2)
    );
    const totalRevenue = Number(
      (revenueTotalsAgg[0]?.totalRevenue || 0).toFixed(2)
    );

    res.json({
      success: true,
      data: {
        summary: {
          totalCustomers,
          totalOperators,
          totalRequests,
          pendingRequests: statusMap.REQUESTED || 0,
          scheduledPickups: statusMap.SCHEDULED || 0,
          completedRequests: statusMap.COMPLETED || 0,
          totalWasteCollectedKg,
          totalRecycledWasteKg,
          totalRevenue,
        },
        charts: {
          monthlyRequests: monthlyRequestsAgg,
          monthlyRevenue: monthlyRevenueAgg,
          categoryDistribution: categoryDistributionAgg,
          recycledVsNonRecycled: [
            { name: 'Recyclable', value: totalRecycledWasteKg },
            { name: 'Non-Recyclable', value: totalNonRecycledWasteKg },
          ],
          statusDistribution: Object.entries(statusMap).map(
            ([status, count]) => ({ status, count })
          ),
          areaStats: areaStatsAgg,
          recyclingCenterPerformance: recyclingCenterAgg,
        },
      },
    });
  })
);

/* ============================================================================
 * B. MANAGE WASTE CATEGORIES
 * ========================================================================== */
const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(500),
  image: z.string().trim().url('Valid image URL is required'),
  acceptedItems: z.array(z.string().trim().min(1)).optional().default([]),
  pricePerKg: z.number().min(0, 'Price per kg must be 0 or higher'),
  isActive: z.boolean().optional().default(true),
});

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await WasteCategory.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: categories });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const parsed = categorySchema.parse(req.body);
    const created = await WasteCategory.create(parsed);
    res.status(201).json({
      success: true,
      message: 'Waste category created successfully.',
      data: created,
    });
  })
);

router.patch(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const parsed = categorySchema.partial().parse(req.body);
    const updated = await WasteCategory.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!updated) {
      res
        .status(404)
        .json({ success: false, message: 'Waste category not found' });
      return;
    }
    res.json({
      success: true,
      message: 'Waste category updated successfully.',
      data: updated,
    });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const category = await WasteCategory.findById(req.params.id);
    if (!category) {
      res
        .status(404)
        .json({ success: false, message: 'Waste category not found' });
      return;
    }

    const isUsed = await CollectionRequest.exists({
      'items.categoryId': category._id,
    });

    if (isUsed) {
      category.isActive = false;
      await category.save();
      res.json({
        success: true,
        deactivatedOnly: true,
        message:
          'Category is referenced in existing collection records, so it was deactivated instead of deleted.',
        data: category,
      });
      return;
    }

    await category.deleteOne();
    res.json({
      success: true,
      deactivatedOnly: false,
      message: 'Unused waste category deleted permanently.',
    });
  })
);

/* ============================================================================
 * C. MANAGE OPERATORS
 * ========================================================================== */
const createOperatorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(5).max(30),
  password: z.string().min(8, 'Temporary password must be at least 8 characters'),
});

const updateOperatorSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(5).max(30).optional(),
  image: z.string().trim().url().or(z.literal('')).optional(),
  isActive: z.boolean().optional(),
});

router.get(
  '/operators',
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();

    const filter: Record<string, unknown> = { role: 'operator' };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    if (status === 'ACTIVE') filter.isActive = true;
    if (status === 'INACTIVE') filter.isActive = false;

    const operators = await User.find(filter).sort({ createdAt: -1 }).lean();

    const statsAgg = await CollectionRequest.aggregate([
      { $match: { assignedOperatorId: { $ne: null } } },
      {
        $group: {
          _id: '$assignedOperatorId',
          totalAssigned: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
          },
          totalCollectedKg: { $sum: { $sum: '$items.actualWeightKg' } },
        },
      },
    ]);

    const statsMap = new Map(
      statsAgg.map((s) => [
        s._id.toString(),
        {
          totalAssigned: s.totalAssigned,
          completedCount: s.completedCount,
          totalCollectedKg: Number((s.totalCollectedKg || 0).toFixed(2)),
        },
      ])
    );

    const enriched = operators.map((op) => ({
      id: op._id.toString(),
      _id: op._id,
      name: op.name,
      email: op.email,
      phone: op.phone || '',
      image: op.image || '',
      role: op.role,
      isActive: op.isActive !== false,
      createdAt: op.createdAt,
      stats: statsMap.get(op._id.toString()) || {
        totalAssigned: 0,
        completedCount: 0,
        totalCollectedKg: 0,
      },
    }));

    res.json({ success: true, data: enriched });
  })
);

router.get(
  '/operators/:id',
  asyncHandler(async (req, res) => {
    const operator = await User.findOne({
      _id: req.params.id,
      role: 'operator',
    }).lean();

    if (!operator) {
      res.status(404).json({ success: false, message: 'Operator not found' });
      return;
    }

    const assignedRequests = await CollectionRequest.find({
      assignedOperatorId: operator._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: {
        operator: {
          ...operator,
          id: operator._id.toString(),
        },
        assignedRequests,
      },
    });
  })
);

router.post(
  '/operators',
  asyncHandler(async (req, res) => {
    const parsed = createOperatorSchema.parse(req.body);

    const existing = await User.findOne({ email: parsed.email });
    if (existing) {
      res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
      return;
    }

    const signUpResult = await auth.api.signUpEmail({
      body: {
        name: parsed.name,
        email: parsed.email,
        password: parsed.password,
        phone: parsed.phone,
      },
    });

    if (!signUpResult?.user?.id) {
      res.status(500).json({
        success: false,
        message: 'Failed to create operator authentication record.',
      });
      return;
    }

    const updatedOperator = await User.findByIdAndUpdate(
      signUpResult.user.id,
      {
        $set: {
          role: 'operator',
          phone: parsed.phone,
          isActive: true,
          emailVerified: true,
        },
      },
      { new: true }
    ).lean();

    res.status(201).json({
      success: true,
      message: 'Operator account created successfully.',
      data: updatedOperator,
    });
  })
);

router.patch(
  '/operators/:id',
  asyncHandler(async (req, res) => {
    const parsed = updateOperatorSchema.parse(req.body);
    const updated = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'operator' },
      { $set: parsed },
      { new: true }
    ).lean();

    if (!updated) {
      res.status(404).json({ success: false, message: 'Operator not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Operator updated successfully.',
      data: updated,
    });
  })
);

router.delete(
  '/operators/:id',
  asyncHandler(async (req, res) => {
    const operator = await User.findOne({
      _id: req.params.id,
      role: 'operator',
    });
    if (!operator) {
      res.status(404).json({ success: false, message: 'Operator not found' });
      return;
    }

    const hasRecords = await CollectionRequest.exists({
      assignedOperatorId: operator._id,
    });

    if (hasRecords) {
      operator.isActive = false;
      await operator.save();
      res.json({
        success: true,
        deactivatedOnly: true,
        message:
          'Operator has existing collection records, so account was deactivated instead of deleted.',
        data: operator,
      });
      return;
    }

    const db = mongoose.connection.db;
    if (db) {
      await db.collection('account').deleteMany({ userId: operator._id });
      await db.collection('session').deleteMany({ userId: operator._id });
    }
    await operator.deleteOne();

    res.json({
      success: true,
      deactivatedOnly: false,
      message: 'Unused operator account deleted permanently.',
    });
  })
);

/* ============================================================================
 * D. MANAGE SERVICE AREAS
 * ========================================================================== */
const areaSchema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

router.get(
  '/areas',
  asyncHandler(async (_req, res) => {
    const areas = await ServiceArea.find().sort({ city: 1, name: 1 }).lean();
    res.json({ success: true, data: areas });
  })
);

router.post(
  '/areas',
  asyncHandler(async (req, res) => {
    const parsed = areaSchema.parse(req.body);
    const created = await ServiceArea.create(parsed);
    res.status(201).json({
      success: true,
      message: 'Service area created successfully.',
      data: created,
    });
  })
);

router.patch(
  '/areas/:id',
  asyncHandler(async (req, res) => {
    const parsed = areaSchema.partial().parse(req.body);
    const updated = await ServiceArea.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!updated) {
      res
        .status(404)
        .json({ success: false, message: 'Service area not found' });
      return;
    }
    res.json({
      success: true,
      message: 'Service area updated successfully.',
      data: updated,
    });
  })
);

router.delete(
  '/areas/:id',
  asyncHandler(async (req, res) => {
    const area = await ServiceArea.findById(req.params.id);
    if (!area) {
      res
        .status(404)
        .json({ success: false, message: 'Service area not found' });
      return;
    }

    const isUsed = await CollectionRequest.exists({ serviceAreaId: area._id });
    if (isUsed) {
      area.isActive = false;
      await area.save();
      res.json({
        success: true,
        deactivatedOnly: true,
        message:
          'Service area is used in collection requests, so it was deactivated instead of deleted.',
        data: area,
      });
      return;
    }

    await area.deleteOne();
    res.json({
      success: true,
      deactivatedOnly: false,
      message: 'Unused service area deleted permanently.',
    });
  })
);

/* ============================================================================
 * D2. MANAGE RECYCLING CENTERS
 * ========================================================================== */
const centerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().min(4).max(250),
  city: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(30).optional().default(''),
  supportedCategories: z.array(z.string().trim()).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

router.get(
  '/recycling-centers',
  asyncHandler(async (_req, res) => {
    const centers = await RecyclingCenter.find().sort({ name: 1 }).lean();
    res.json({ success: true, data: centers });
  })
);

router.post(
  '/recycling-centers',
  asyncHandler(async (req, res) => {
    const parsed = centerSchema.parse(req.body);
    const created = await RecyclingCenter.create(parsed);
    res.status(201).json({
      success: true,
      message: 'Recycling center created successfully.',
      data: created,
    });
  })
);

router.patch(
  '/recycling-centers/:id',
  asyncHandler(async (req, res) => {
    const parsed = centerSchema.partial().parse(req.body);
    const updated = await RecyclingCenter.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!updated) {
      res
        .status(404)
        .json({ success: false, message: 'Recycling center not found' });
      return;
    }
    res.json({
      success: true,
      message: 'Recycling center updated successfully.',
      data: updated,
    });
  })
);

router.delete(
  '/recycling-centers/:id',
  asyncHandler(async (req, res) => {
    const center = await RecyclingCenter.findById(req.params.id);
    if (!center) {
      res
        .status(404)
        .json({ success: false, message: 'Recycling center not found' });
      return;
    }
    const isUsed = await CollectionRequest.exists({
      'items.recyclingCenterId': center._id,
    });
    if (isUsed) {
      center.isActive = false;
      await center.save();
      res.json({
        success: true,
        deactivatedOnly: true,
        message:
          'Recycling center is referenced in processing records, so it was deactivated.',
        data: center,
      });
      return;
    }
    await center.deleteOne();
    res.json({
      success: true,
      deactivatedOnly: false,
      message: 'Unused recycling center deleted.',
    });
  })
);

/* ============================================================================
 * E. MANAGE COLLECTION REQUESTS
 * ========================================================================== */
router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const paymentStatus = String(req.query.paymentStatus || '').trim();
    const sortBy =
      req.query.sortBy === 'preferredPickupDate'
        ? 'preferredPickupDate'
        : 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const filter: Record<string, unknown> = {};
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      filter.paymentStatus = paymentStatus;
    }
    if (search) {
      filter.$or = [
        { requestNumber: { $regex: search, $options: 'i' } },
        { 'customerInfo.name': { $regex: search, $options: 'i' } },
        { 'customerInfo.email': { $regex: search, $options: 'i' } },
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
    const request = await CollectionRequest.findById(req.params.id).lean();
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: 'Collection request not found' });
      return;
    }
    const payments = await Payment.find({ requestId: request._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: { request, payments } });
  })
);

router.patch(
  '/requests/:id/approve',
  asyncHandler(async (req, res) => {
    const { operatorId } = z
      .object({ operatorId: z.string().min(1, 'Operator is required') })
      .parse(req.body);

    const request = await CollectionRequest.findById(req.params.id);
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: 'Collection request not found' });
      return;
    }

    if (request.status !== 'REQUESTED') {
      res.status(400).json({
        success: false,
        message: `Only REQUESTED requests can be approved (current: ${request.status}).`,
      });
      return;
    }

    const operator = await User.findOne({
      _id: operatorId,
      role: 'operator',
      isActive: true,
    });
    if (!operator) {
      res.status(400).json({
        success: false,
        message: 'Selected operator is invalid or inactive.',
      });
      return;
    }

    request.assignedOperatorId = operator._id;
    request.assignedOperatorInfo = {
      name: operator.name,
      email: operator.email,
      phone: operator.phone || '',
    };
    request.status = 'APPROVED';
    request.approvedAt = new Date();
    await request.save();

    await Promise.all([
      createNotification({
        userId: request.customerId,
        title: 'Collection Request Approved',
        message: `Your request ${request.requestNumber} has been approved and assigned to ${operator.name}.`,
        type: 'REQUEST_APPROVED',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      }),
      createNotification({
        userId: operator._id,
        title: 'New Pickup Assigned',
        message: `You have been assigned request ${request.requestNumber} in ${request.cityOrArea}.`,
        type: 'REQUEST_APPROVED',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      }),
    ]);

    res.json({
      success: true,
      message: 'Request approved and operator assigned.',
      data: request,
    });
  })
);

router.patch(
  '/requests/:id/reassign',
  asyncHandler(async (req, res) => {
    const { operatorId } = z
      .object({ operatorId: z.string().min(1, 'Operator is required') })
      .parse(req.body);

    const request = await CollectionRequest.findById(req.params.id);
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: 'Collection request not found' });
      return;
    }

    if (!['APPROVED', 'SCHEDULED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message:
          'Operator can only be reassigned before waste collection starts (APPROVED or SCHEDULED).',
      });
      return;
    }

    const operator = await User.findOne({
      _id: operatorId,
      role: 'operator',
      isActive: true,
    });
    if (!operator) {
      res.status(400).json({
        success: false,
        message: 'Selected operator is invalid or inactive.',
      });
      return;
    }

    const previousOperatorId = request.assignedOperatorId;
    request.assignedOperatorId = operator._id;
    request.assignedOperatorInfo = {
      name: operator.name,
      email: operator.email,
      phone: operator.phone || '',
    };
    await request.save();

    await Promise.all([
      createNotification({
        userId: operator._id,
        title: 'Request Reassigned to You',
        message: `Request ${request.requestNumber} has been assigned to you.`,
        type: 'REQUEST_APPROVED',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      }),
      createNotification({
        userId: request.customerId,
        title: 'Operator Updated',
        message: `Request ${request.requestNumber} has been reassigned to operator ${operator.name}.`,
        type: 'GENERAL',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      }),
      ...(previousOperatorId &&
      previousOperatorId.toString() !== operator._id.toString()
        ? [
            createNotification({
              userId: previousOperatorId,
              title: 'Request Reassigned',
              message: `Request ${request.requestNumber} was reassigned to another operator.`,
              type: 'GENERAL',
              relatedRequestId: request._id,
              relatedRequestNumber: request.requestNumber,
            }),
          ]
        : []),
    ]);

    res.json({
      success: true,
      message: 'Operator reassigned successfully.',
      data: request,
    });
  })
);

router.patch(
  '/requests/:id/reject',
  asyncHandler(async (req, res) => {
    const { reason } = z
      .object({
        reason: z
          .string()
          .trim()
          .min(3, 'Please provide a rejection reason (at least 3 characters)')
          .max(500),
      })
      .parse(req.body);

    const request = await CollectionRequest.findById(req.params.id);
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: 'Collection request not found' });
      return;
    }

    if (!['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot reject request after collection starts (current: ${request.status}).`,
      });
      return;
    }

    request.status = 'REJECTED';
    request.rejectedAt = new Date();
    request.rejectionReason = reason;
    await request.save();

    await createNotification({
      userId: request.customerId,
      title: 'Collection Request Rejected',
      message: `Your request ${request.requestNumber} was rejected. Reason: ${reason}`,
      type: 'REQUEST_REJECTED',
      relatedRequestId: request._id,
      relatedRequestNumber: request.requestNumber,
    });

    if (request.assignedOperatorId) {
      await createNotification({
        userId: request.assignedOperatorId,
        title: 'Assigned Request Rejected',
        message: `Request ${request.requestNumber} was rejected by Admin.`,
        type: 'REQUEST_REJECTED',
        relatedRequestId: request._id,
        relatedRequestNumber: request.requestNumber,
      });
    }

    res.json({
      success: true,
      message: 'Collection request rejected.',
      data: request,
    });
  })
);

router.delete(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    const request = await CollectionRequest.findById(req.params.id);
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: 'Collection request not found' });
      return;
    }

    const hasPayments = await Payment.exists({ requestId: request._id });
    const hasCollectionData = ![
      'REQUESTED',
      'APPROVED',
      'REJECTED',
      'CANCELLED',
    ].includes(request.status);

    if (hasPayments || hasCollectionData) {
      res.status(400).json({
        success: false,
        message:
          'Cannot delete requests that contain collection or payment records.',
      });
      return;
    }

    await request.deleteOne();
    res.json({
      success: true,
      message: 'Collection request deleted.',
    });
  })
);

export default router;
