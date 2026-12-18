export type UserRole = 'admin' | 'operator' | 'customer';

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

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
}

export interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedItems: string[];
  pricePerKg: number;
  isActive: boolean;
  createdAt?: string;
}

export interface ServiceArea {
  _id: string;
  name: string;
  city: string;
  description: string;
  isActive: boolean;
}

export interface RecyclingCenter {
  _id: string;
  name: string;
  address: string;
  city: string;
  phone?: string;
  supportedCategories: string[];
  isActive: boolean;
}

export interface RequestWasteItem {
  _id: string;
  categoryId: string;
  categoryName: string;
  unitPricePerKg: number;
  estimatedWeightKg: number;
  description?: string;
  wasteImage?: string;
  actualWeightKg: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  recyclingCenterId?: string;
  recyclingCenterName?: string;
  processingNotes?: string;
  processingStatus: ProcessingStatus;
  processedAt?: string;
}

export interface CollectionRequest {
  _id: string;
  requestNumber: string;
  customerId: string;
  customerInfo: {
    name: string;
    email: string;
    phone?: string;
  };
  items: RequestWasteItem[];
  pickupAddress: string;
  serviceAreaId: string;
  cityOrArea: string;
  preferredPickupDate: string;
  preferredTimeSlot: string;
  additionalInstructions?: string;
  assignedOperatorId?: string;
  assignedOperatorInfo?: {
    name: string;
    email: string;
    phone?: string;
  };
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  cancelledAt?: string;
  cancelledByRole?: 'customer' | 'admin';
  cancellationReason?: string;
  scheduledPickupDate?: string;
  scheduledTimeSlot?: string;
  collectionProofImage?: string;
  collectionNotes?: string;
  collectedAt?: string;
  estimatedTotalFee: number;
  finalTotalFee?: number;
  finalFeeConfirmedAt?: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  _id: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  stripeSessionId?: string;
  transactionId?: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';
  paidAt?: string;
  failureReason?: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  relatedRequestId?: string;
  relatedRequestNumber?: string;
  isRead: boolean;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
