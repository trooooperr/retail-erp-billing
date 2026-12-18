import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      index: true,
    },
    category: {
      type: String,
      default: 'OTHER',
      trim: true,
      uppercase: true,
      index: true,
    },
    hsn: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: (v) => !v || /^\d{4,8}$/.test(v),
        message: 'HSN number must be 4 to 8 digits',
      },
    },
    mrp: {
      type: Number,
      required: [true, 'MRP is required'],
      min: 0,
    },
    boxRate: {
      type: Number,
      required: [true, 'Box rate (inclusive of GST) is required'],
      min: 0,
    },
    piecesPerBox: {
      type: Number,
      required: [true, 'Packets/Pieces per box is required'],
      min: 1,
      default: 1,
    },
    gstRate: {
      type: Number,
      required: true,
      default: 5,
      min: 0,
      max: 28,
    },
    defaultFree: {
      type: Number,
      default: 0,
      min: 0,
    },
    stockPieces: {
      type: Number,
      default: 0,
      min: 0,
    },
    lowStockThresholdPieces: {
      type: Number,
      default: 24,
      min: 0,
    },
    lowStockAlertSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

itemSchema.index({ name: 'text', hsn: 'text' });

export const Item = mongoose.model('Item', itemSchema);
