import express from 'express';
import { getOrCreateSettings, Settings } from '../models/Settings.js';
import { sendTestEmail } from '../services/emailService.js';

const router = express.Router();

function getTodayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

router.get('/', async (req, res, next) => {
  try {
    let settings = await getOrCreateSettings();
    const today = getTodayIST();
    if (settings.lastInvoiceDate && settings.lastInvoiceDate !== today) {
      settings = await Settings.findOneAndUpdate(
        { key: 'default' },
        {
          $set: {
            nextInvoiceNumber: settings.dailyResetStartNumber || 1001,
            lastInvoiceDate: today,
          },
        },
        { new: true }
      );
    }
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const allowedFields = [
      'businessName',
      'businessAddress',
      'businessPhone',
      'fssaiNumber',
      'businessEmail',
      'alertEmail',
      'gstNumber',
      'invoicePrefix',
      'nextInvoiceNumber',
      'invoiceNumberPadding',
      'termsAndConditions',
      'lowStockAlertEnabled',
      'defaultLowStockThreshold',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const settings = await Settings.findOneAndUpdate(
      { key: 'default' },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    );
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

router.post('/test-email', async (req, res, next) => {
  try {
    const result = await sendTestEmail();
    res.json({ message: `Test email sent to ${result.recipient}`, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
