import mongoose from 'mongoose';

const invoiceItemSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
    },
    name: { type: String, required: true },
    hsn: { type: String, required: true },
    mrp: { type: Number, required: true },
    qty: { type: Number, required: true, min: 0.01 },
    unit: { type: String, enum: ['P', 'B'], required: true },
    piecesPerBox: { type: Number, required: true, default: 1 },
    totalPiecesDeducted: { type: Number, required: true, default: 0 },
    free: { type: Number, default: 0, min: 0 },
    boxRate: { type: Number, required: true },
    appliedRate: { type: Number, required: true },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    discountAmount: { type: Number, default: 0 },
    sgstPercent: { type: Number, required: true },
    cgstPercent: { type: Number, required: true },
    taxableAmount: { type: Number, required: true },
    sgstAmount: { type: Number, required: true },
    cgstAmount: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    businessSnapshot: {
      businessName: String,
      businessAddress: String,
      businessPhone: String,
      fssaiNumber: String,
      businessEmail: String,
      gstNumber: String,
      termsAndConditions: String,
    },
    dealer: {
      dealerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Dealer',
      },
      name: { type: String, required: true },
      phone: { type: String, default: '' },
      gstNumber: { type: String, default: '' },
      address: { type: String, default: '' },
    },
    items: {
      type: [invoiceItemSchema],
      validate: [(arr) => arr.length > 0, 'Invoice must have at least one item'],
    },
    subTotal: { type: Number, required: true },
    sgstPayable: { type: Number, required: true },
    cgstPayable: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    amountInWords: { type: String, required: true },
  },
  { timestamps: true }
);

invoiceSchema.index({ invoiceDate: -1 });
invoiceSchema.index({ 'dealer.name': 'text', invoiceNumber: 'text' });

export const Invoice = mongoose.model('Invoice', invoiceSchema);
