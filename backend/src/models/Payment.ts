import mongoose, { Schema, Document } from 'mongoose';

export type PaymentRecordStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';

export interface IPayment extends Document {
  requestId: mongoose.Types.ObjectId;
  requestNumber: string;
  customerId: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  paymentMethod: string;
  stripeSessionId?: string;
  transactionId?: string;
  status: PaymentRecordStatus;
  paidAt?: Date;
  failureReason?: string;
  gatewayResponse?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: 'CollectionRequest',
      required: true,
      index: true,
    },
    requestNumber: {
      type: String,
      required: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'bdt',
    },
    paymentMethod: {
      type: String,
      default: 'stripe',
    },
    stripeSessionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    transactionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    paidAt: Date,
    failureReason: String,
    gatewayResponse: {
      type: Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

export const Payment: mongoose.Model<IPayment> =
  (mongoose.models.Payment as mongoose.Model<IPayment>) ||
  mongoose.model<IPayment>('Payment', paymentSchema);
