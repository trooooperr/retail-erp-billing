import express from 'express';
import { Invoice } from '../models/Invoice.js';
import { Item } from '../models/Item.js';
import { Dealer } from '../models/Dealer.js';
import { StockLog } from '../models/StockLog.js';
import { getOrCreateSettings, Settings } from '../models/Settings.js';
import { calculateLineItem, round2 } from '../services/invoiceCalculator.js';
import { amountToIndianWords } from '../services/numberToWords.js';
import { sendLowStockEmailAlert } from '../services/emailService.js';

const router = express.Router();

function formatInvoiceNumber(prefix, num, padding) {
  const padded = String(num).padStart(padding || 4, '0');
  return `${prefix || ''}${padded}`;
}

function getTodayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

router.get('/', async (req, res, next) => {
  try {
    const { search = '', fromDate = '', toDate = '', limit = 100 } = req.query;
    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ invoiceNumber: regex }, { 'dealer.name': regex }];
    }
    if (fromDate || toDate) {
      query.invoiceDate = {};
      if (fromDate) {
        query.invoiceDate.$gte = new Date(`${fromDate}T00:00:00.000+05:30`);
      }
      if (toDate) {
        query.invoiceDate.$lte = new Date(`${toDate}T23:59:59.999+05:30`);
      }
    }
    const invoices = await Invoice.find(query)
      .sort({ invoiceDate: -1, createdAt: -1 })
      .limit(Math.min(300, Number(limit) || 100))
      .lean();
    res.json(invoices);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id).lean();
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json(invoice);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { dealerId, dealerOverride, dueDate, items: requestedItems } = req.body;

    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return res.status(400).json({ error: 'At least one item is required' });
    }

    // Resolve dealer
    let dealerData = dealerOverride || null;
    if (dealerId) {
      const dealerDoc = await Dealer.findById(dealerId).lean();
      if (!dealerDoc) {
        return res.status(404).json({ error: 'Selected dealer not found' });
      }
      dealerData = {
        dealerId: dealerDoc._id,
        name: dealerDoc.name,
        phone: dealerDoc.phone || '',
        gstNumber: dealerDoc.gstNumber || '',
        address: dealerDoc.address || '',
      };
    }

    if (!dealerData || !dealerData.name) {
      return res.status(400).json({ error: 'Dealer details are required' });
    }

    // Fetch all referenced items
    const itemIds = requestedItems.map((i) => i.itemId);
    const itemDocs = await Item.find({ _id: { $in: itemIds } });
    const itemMap = new Map(itemDocs.map((doc) => [String(doc._id), doc]));

    const calculatedLines = [];
    const requestedByItem = new Map();
    for (const reqLine of requestedItems) {
      const itemDoc = itemMap.get(String(reqLine.itemId));
      if (!itemDoc) {
        return res.status(404).json({ error: `Item not found: ${reqLine.itemId}` });
      }
      if (!reqLine.qty || Number(reqLine.qty) <= 0) {
        return res.status(400).json({ error: `Invalid quantity for ${itemDoc.name}` });
      }
      const unit = reqLine.unit === 'P' ? 'P' : 'B';
      const line = calculateLineItem({
        itemDoc,
        qty: reqLine.qty,
        unit,
        free: reqLine.free ?? itemDoc.defaultFree ?? 0,
        discountPercent: reqLine.discountPercent ?? 0,
      });
      const totalWanted = (requestedByItem.get(String(itemDoc._id)) || 0) + line.totalPiecesDeducted;
      if (totalWanted > itemDoc.stockPieces) {
        return res.status(400).json({
          error: `Insufficient stock for ${itemDoc.name}. Current stock: ${itemDoc.stockPieces} P`,
        });
      }
      requestedByItem.set(String(itemDoc._id), totalWanted);
      calculatedLines.push(line);
    }

    const subTotal = round2(
      calculatedLines.reduce((sum, l) => sum + l.taxableAmount, 0)
    );
    const sgstPayable = round2(
      calculatedLines.reduce((sum, l) => sum + l.sgstAmount, 0)
    );
    const cgstPayable = round2(
      calculatedLines.reduce((sum, l) => sum + l.cgstAmount, 0)
    );
    const grandTotal = round2(
      calculatedLines.reduce((sum, l) => sum + l.lineTotal, 0)
    );
    const amountInWords = amountToIndianWords(grandTotal);

    // Reset daily counter if date changed (IST), then atomically increment
    const currentSettings = await getOrCreateSettings();
    const today = getTodayIST();
    if (currentSettings.lastInvoiceDate !== today) {
      await Settings.updateOne(
        { key: 'default', lastInvoiceDate: { $ne: today } },
        {
          $set: {
            nextInvoiceNumber: currentSettings.dailyResetStartNumber || 1001,
            lastInvoiceDate: today,
          },
        }
      );
    }

    const settings = await Settings.findOneAndUpdate(
      { key: 'default' },
      { $inc: { nextInvoiceNumber: 1 }, $set: { lastInvoiceDate: today } },
      { new: false }
    );
    const seqNum = settings.nextInvoiceNumber;
    const invoiceNumber = formatInvoiceNumber(
      settings.invoicePrefix,
      seqNum,
      settings.invoiceNumberPadding
    );

    const invoice = await Invoice.create({
      invoiceNumber,
      invoiceDate: new Date(),
      dueDate: dueDate ? new Date(dueDate) : null,
      businessSnapshot: {
        businessName: settings.businessName,
        businessAddress: settings.businessAddress,
        businessPhone: settings.businessPhone,
        fssaiNumber: settings.fssaiNumber,
        businessEmail: settings.businessEmail,
        gstNumber: settings.gstNumber,
        termsAndConditions: settings.termsAndConditions,
      },
      dealer: dealerData,
      items: calculatedLines,
      subTotal,
      sgstPayable,
      cgstPayable,
      grandTotal,
      amountInWords,
    });

    // Deduct stock & record StockLogs
    const newlyLowStockItems = [];
    for (const line of calculatedLines) {
      const itemDoc = itemMap.get(String(line.itemId));
      const prevStock = itemDoc.stockPieces;
      const newStock = Math.max(0, prevStock - line.totalPiecesDeducted);
      itemDoc.stockPieces = newStock;

      const threshold = itemDoc.lowStockThresholdPieces ?? settings.defaultLowStockThreshold ?? 24;
      if (newStock <= threshold && !itemDoc.lowStockAlertSent) {
        newlyLowStockItems.push(itemDoc);
      }

      await itemDoc.save();

      await StockLog.create({
        itemId: itemDoc._id,
        itemName: itemDoc.name,
        type: 'OUT',
        piecesChanged: -line.totalPiecesDeducted,
        displayQty: `${line.qty} ${line.unit}${line.free > 0 ? ` + ${line.free} Free` : ''}`,
        previousStockPieces: prevStock,
        newStockPieces: newStock,
        reason: `Invoice ${invoice.invoiceNumber}`,
        invoiceId: invoice._id,
      });
    }

    // Trigger low stock email alert asynchronously (non-blocking for invoice creation)
    let emailAlertResult = null;
    if (newlyLowStockItems.length > 0) {
      try {
        emailAlertResult = await sendLowStockEmailAlert(newlyLowStockItems);
        if (emailAlertResult.sent) {
          await Item.updateMany(
            { _id: { $in: newlyLowStockItems.map((i) => i._id) } },
            { $set: { lowStockAlertSent: true } }
          );
        }
      } catch (emailErr) {
        console.error('Failed to send low-stock email alert:', emailErr.message);
        emailAlertResult = { sent: false, reason: emailErr.message };
      }
    }

    res.status(201).json({
      invoice,
      lowStockTriggered: newlyLowStockItems.map((i) => i.name),
      emailAlertResult,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    // Restore stock for deleted invoice
    for (const line of invoice.items) {
      if (!line.itemId) continue;
      const itemDoc = await Item.findById(line.itemId);
      if (!itemDoc) continue;
      const prev = itemDoc.stockPieces;
      const nextStock = prev + (line.totalPiecesDeducted || 0);
      itemDoc.stockPieces = nextStock;
      if (nextStock > itemDoc.lowStockThresholdPieces) {
        itemDoc.lowStockAlertSent = false;
      }
      await itemDoc.save();

      await StockLog.create({
        itemId: itemDoc._id,
        itemName: itemDoc.name,
        type: 'IN',
        piecesChanged: line.totalPiecesDeducted || 0,
        displayQty: `${line.qty} ${line.unit}`,
        previousStockPieces: prev,
        newStockPieces: nextStock,
        reason: `Invoice ${invoice.invoiceNumber} Cancelled/Deleted`,
      });
    }

    await invoice.deleteOne();
    res.json({ message: 'Invoice deleted and stock restored' });
  } catch (err) {
    next(err);
  }
});

export default router;
