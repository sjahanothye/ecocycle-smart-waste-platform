import mongoose, { Schema, Document } from 'mongoose';

export type RequestStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SCHEDULED'
  | 'COLLECTED'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';

export type ProcessingStatus = 'PENDING' | 'PROCESSED';

export interface IRequestWasteItem {
  categoryId: mongoose.Types.ObjectId;
  categoryName: string;
  unitPricePerKg: number;
  estimatedWeightKg: number;
  description?: string;
  wasteImage?: string;
  actualWeightKg: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  recyclingCenterId?: mongoose.Types.ObjectId;
  recyclingCenterName?: string;
  processingNotes?: string;
  processingStatus: ProcessingStatus;
  processedAt?: Date;
}

export interface ICollectionRequest extends Document {
  requestNumber: string;
  customerId: mongoose.Types.ObjectId;
  customerInfo: {
    name: string;
    email: string;
    phone?: string;
  };
  items: IRequestWasteItem[];
  pickupAddress: string;
  serviceAreaId: mongoose.Types.ObjectId;
  cityOrArea: string;
  preferredPickupDate: Date;
  preferredTimeSlot: string;
  additionalInstructions?: string;
  assignedOperatorId?: mongoose.Types.ObjectId;
  assignedOperatorInfo?: {
    name: string;
    email: string;
    phone?: string;
  };
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  cancelledAt?: Date;
  cancelledByRole?: 'customer' | 'admin';
  cancellationReason?: string;
  scheduledPickupDate?: Date;
  scheduledTimeSlot?: string;
  collectionProofImage?: string;
  collectionNotes?: string;
  collectedAt?: Date;
  estimatedTotalFee: number;
  finalTotalFee?: number;
  finalFeeConfirmedAt?: Date;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const requestWasteItemSchema = new Schema<IRequestWasteItem>(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'WasteCategory',
      required: true,
    },
    categoryName: {
      type: String,
      required: true,
    },
    unitPricePerKg: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedWeightKg: {
      type: Number,
      required: true,
      min: 0.1,
    },
    description: {
      type: String,
      default: '',
    },
    wasteImage: {
      type: String,
      default: '',
    },
    actualWeightKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    recyclableWeightKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    nonRecyclableWeightKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    recyclingCenterId: {
      type: Schema.Types.ObjectId,
      ref: 'RecyclingCenter',
    },
    recyclingCenterName: {
      type: String,
      default: '',
    },
    processingNotes: {
      type: String,
      default: '',
    },
    processingStatus: {
      type: String,
      enum: ['PENDING', 'PROCESSED'],
      default: 'PENDING',
    },
    processedAt: {
      type: Date,
    },
  },
  { _id: true }
);

const collectionRequestSchema = new Schema<ICollectionRequest>(
  {
    requestNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    customerInfo: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
    },
    items: {
      type: [requestWasteItemSchema],
      required: true,
      validate: [
        (val: IRequestWasteItem[]) => val.length > 0,
        'At least one waste category is required',
      ],
    },
    pickupAddress: {
      type: String,
      required: true,
      trim: true,
    },
    serviceAreaId: {
      type: Schema.Types.ObjectId,
      ref: 'ServiceArea',
      required: true,
    },
    cityOrArea: {
      type: String,
      required: true,
      trim: true,
    },
    preferredPickupDate: {
      type: Date,
      required: true,
    },
    preferredTimeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    additionalInstructions: {
      type: String,
      default: '',
    },
    assignedOperatorId: {
      type: Schema.Types.ObjectId,
      index: true,
    },
    assignedOperatorInfo: {
      name: { type: String },
      email: { type: String },
      phone: { type: String },
    },
    approvedAt: Date,
    rejectedAt: Date,
    rejectionReason: String,
    cancelledAt: Date,
    cancelledByRole: {
      type: String,
      enum: ['customer', 'admin'],
    },
    cancellationReason: String,
    scheduledPickupDate: Date,
    scheduledTimeSlot: String,
    collectionProofImage: String,
    collectionNotes: String,
    collectedAt: Date,
    estimatedTotalFee: {
      type: Number,
      required: true,
      min: 0,
    },
    finalTotalFee: {
      type: Number,
      min: 0,
    },
    finalFeeConfirmedAt: Date,
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'APPROVED',
        'REJECTED',
        'SCHEDULED',
        'COLLECTED',
        'AWAITING_PAYMENT',
        'PAID',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'REQUESTED',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PAID', 'FAILED'],
      default: 'UNPAID',
      index: true,
    },
    completedAt: Date,
  },
  { timestamps: true }
);

export const CollectionRequest: mongoose.Model<ICollectionRequest> =
  (mongoose.models.CollectionRequest as mongoose.Model<ICollectionRequest>) ||
  mongoose.model<ICollectionRequest>(
    'CollectionRequest',
    collectionRequestSchema
  );
