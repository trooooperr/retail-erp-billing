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
      default: 'DHAIRYA ENTERPRISES',
      trim: true,
    },
    businessAddress: {
      type: String,
      default: 'Chaksa Hussain pachperwa, Near Gupta Atta Chakki, Gorakhnath, Gorakhpur',
      trim: true,
    },
    businessPhone: {
      type: String,
      default: '9651308536',
      trim: true,
      validate: {
        validator: (v) => /^\d{10}$/.test(v),
        message: 'Business phone number must be exactly 10 digits',
      },
    },
    fssaiNumber: {
      type: String,
      default: '22726626000248',
      trim: true,
      validate: {
        validator: (v) => !v || /^\d{14}$/.test(v),
        message: 'FSSAI number must be exactly 14 digits',
      },
    },
    businessEmail: {
      type: String,
      default: 'dhairyaenterprises27@gmail.com',
      trim: true,
    },
    alertEmail: {
      type: String,
      default: '',
      trim: true,
    },
    gstNumber: {
      type: String,
      default: '09BHTPG7040M1ZQ',
      trim: true,
      uppercase: true,
      validate: {
        validator: (v) => !v || /^[0-9A-Z]{15}$/.test(v),
        message: 'GST number must be exactly 15 characters',
      },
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
    lastInvoiceDate: {
      type: String,
      default: '',
    },
    dailyResetStartNumber: {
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
