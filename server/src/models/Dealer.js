import mongoose from 'mongoose';

const dealerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Dealer name is required'],
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: (v) => !v || /^\d{10}$/.test(v),
        message: 'Phone number must be exactly 10 digits',
      },
    },
    gstNumber: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
      validate: {
        validator: (v) => !v || /^[0-9A-Z]{15}$/.test(v),
        message: 'GST number must be exactly 15 characters',
      },
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    state: {
      type: String,
      default: '',
      trim: true,
    },
    email: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

dealerSchema.index({ name: 'text', phone: 'text', gstNumber: 'text' });

export const Dealer = mongoose.model('Dealer', dealerSchema);
