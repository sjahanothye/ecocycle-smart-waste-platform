import mongoose, { Schema, Document } from 'mongoose';

export interface IWasteCategory extends Document {
  name: string;
  description: string;
  image: string;
  acceptedItems: string[];
  pricePerKg: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const wasteCategorySchema = new Schema<IWasteCategory>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: true,
      trim: true,
    },
    acceptedItems: {
      type: [String],
      default: [],
    },
    pricePerKg: {
      type: Number,
      required: true,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const WasteCategory: mongoose.Model<IWasteCategory> =
  (mongoose.models.WasteCategory as mongoose.Model<IWasteCategory>) ||
  mongoose.model<IWasteCategory>('WasteCategory', wasteCategorySchema);
