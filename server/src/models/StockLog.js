import mongoose from 'mongoose';

const stockLogSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['IN', 'OUT', 'ADJUSTMENT'],
      required: true,
    },
    piecesChanged: {
      type: Number,
      required: true,
    },
    displayQty: {
      type: String,
      default: '',
    },
    previousStockPieces: {
      type: Number,
      required: true,
    },
    newStockPieces: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      default: '',
    },
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
      default: null,
    },
  },
  { timestamps: true }
);

stockLogSchema.index({ createdAt: -1 });

export const StockLog = mongoose.model('StockLog', stockLogSchema);
