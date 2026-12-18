import mongoose, { Schema, Document } from 'mongoose';

export interface IRecyclingCenter extends Document {
  name: string;
  address: string;
  city: string;
  phone?: string;
  supportedCategories: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const recyclingCenterSchema = new Schema<IRecyclingCenter>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    supportedCategories: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const RecyclingCenter: mongoose.Model<IRecyclingCenter> =
  (mongoose.models.RecyclingCenter as mongoose.Model<IRecyclingCenter>) ||
  mongoose.model<IRecyclingCenter>('RecyclingCenter', recyclingCenterSchema);
