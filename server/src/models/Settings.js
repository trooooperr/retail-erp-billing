import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    businessName: {
      type: String,
      default: 'R V ENTERPRISES',
      trim: true,
    },
    businessAddress: {
      type: String,
      default: 'MIRJAPUR PACHPERWA NEAR RAILWAY CROSSING, GORAKHPUR 273015',
      trim: true,
    },
    businessPhone: {
      type: String,
      default: '9267932717',
      trim: true,
    },
    fssaiNumber: {
      type: String,
      default: '12722031000802',
      trim: true,
    },
    businessEmail: {
      type: String,
      default: 'rventerprises987@gmail.com',
      trim: true,
    },
    alertEmail: {
      type: String,
      default: '',
      trim: true,
    },
    gstNumber: {
      type: String,
      default: '09BASPP2415B1ZO',
      trim: true,
    },
    invoicePrefix: {
      type: String,
      default: 'A00',
      trim: true,
    },
    nextInvoiceNumber: {
      type: Number,
      default: 1001,
      min: 1,
    },
    invoiceNumberPadding: {
      type: Number,
      default: 4,
      min: 1,
      max: 10,
    },
    termsAndConditions: {
      type: String,
      default:
        'Goods once sold will not be taken back or exchanged.\nBills not paid due date will attract 24% interest.',
    },
    lowStockAlertEnabled: {
      type: Boolean,
      default: true,
    },
    defaultLowStockThreshold: {
      type: Number,
      default: 24,
      min: 0,
    },
  },
  { timestamps: true }
);

export const Settings = mongoose.model('Settings', settingsSchema);

export async function getOrCreateSettings() {
  let settings = await Settings.findOne({ key: 'default' });
  if (!settings) {
    settings = await Settings.create({ key: 'default' });
  }
  return settings;
}
