import express from 'express';
import { Item } from '../models/Item.js';
import { StockLog } from '../models/StockLog.js';
import { sendLowStockEmailAlert } from '../services/emailService.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: regex }, { hsn: regex }];
    }
    const items = await Item.find(query).sort({ name: 1 }).lean();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      name,
      hsn,
      mrp,
      boxRate,
      piecesPerBox,
      gstRate,
      defaultFree,
      initialStockQty = 0,
      initialStockUnit = 'B',
      stockPieces,
      lowStockThresholdPieces,
    } = req.body;

    const ppb = Math.max(1, Number(piecesPerBox) || 1);
    const computedStockPieces =
      stockPieces !== undefined
        ? Math.max(0, Math.round(Number(stockPieces)))
        : Math.max(
            0,
            Math.round(
              initialStockUnit === 'B'
                ? Number(initialStockQty || 0) * ppb
                : Number(initialStockQty || 0)
            )
          );

    const item = await Item.create({
      name,
      hsn,
      mrp: Number(mrp),
      boxRate: Number(boxRate),
      piecesPerBox: ppb,
      gstRate: Number(gstRate ?? 5),
      defaultFree: Number(defaultFree ?? 0),
      stockPieces: computedStockPieces,
      lowStockThresholdPieces: Number(lowStockThresholdPieces ?? 24),
    });

    if (computedStockPieces > 0) {
      await StockLog.create({
        itemId: item._id,
        itemName: item.name,
        type: 'IN',
        piecesChanged: computedStockPieces,
        displayQty: `${initialStockQty} ${initialStockUnit}`,
        previousStockPieces: 0,
        newStockPieces: computedStockPieces,
        reason: 'Opening Stock',
      });
    }

    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const item = await Item.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json({ message: 'Item deleted' });
  } catch (err) {
    next(err);
  }
});

// Add or adjust stock (in Boxes or Pieces)
router.post('/:id/stock', async (req, res, next) => {
  try {
    const { qty, unit = 'B', type = 'IN', reason = 'Manual Restock' } = req.body;
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const numericQty = Number(qty);
    if (!Number.isFinite(numericQty) || numericQty <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0' });
    }

    const piecesDelta = Math.round(
      unit === 'B' ? numericQty * Math.max(1, item.piecesPerBox) : numericQty
    );

    const prev = item.stockPieces;
    const signedDelta = type === 'OUT' ? -piecesDelta : piecesDelta;
    const nextStock = Math.max(0, prev + signedDelta);

    item.stockPieces = nextStock;
    if (nextStock > item.lowStockThresholdPieces) {
      item.lowStockAlertSent = false;
    }
    await item.save();

    await StockLog.create({
      itemId: item._id,
      itemName: item.name,
      type: type === 'OUT' ? 'OUT' : 'IN',
      piecesChanged: signedDelta,
      displayQty: `${numericQty} ${unit}`,
      previousStockPieces: prev,
      newStockPieces: nextStock,
      reason,
    });

    if (
      type === 'OUT' &&
      nextStock <= item.lowStockThresholdPieces &&
      !item.lowStockAlertSent
    ) {
      const emailRes = await sendLowStockEmailAlert([item]);
      if (emailRes.sent) {
        item.lowStockAlertSent = true;
        await item.save();
      }
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
});

export default router;
