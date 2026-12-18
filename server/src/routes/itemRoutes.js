import express from 'express';
import { Item } from '../models/Item.js';
import { StockLog } from '../models/StockLog.js';
import { sendLowStockEmailAlert } from '../services/emailService.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search = '', category = '' } = req.query;
    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: regex }, { hsn: regex }, { category: regex }];
    }
    if (category.trim() && category !== 'ALL') {
      query.category = category.trim().toUpperCase();
    }
    const items = await Item.find(query).sort({ category: 1, name: 1 }).lean();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      name,
      category = 'OTHER',
      hsn = '',
      mrp,
      boxRate,
      piecesPerBox,
      gstRate,
      defaultFree,
      initialBoxes = 0,
      initialPackets = 0,
      initialStockQty = 0,
      initialStockUnit = 'B',
      stockPieces,
      lowStockThresholdPieces,
    } = req.body;

    const ppb = Math.max(1, Number(piecesPerBox) || 1);
    const hasBoxesOrPackets =
      Number(initialBoxes || 0) > 0 || Number(initialPackets || 0) > 0;
    const computedStockPieces =
      stockPieces !== undefined
        ? Math.max(0, Math.round(Number(stockPieces)))
        : hasBoxesOrPackets
        ? Math.max(
            0,
            Math.round(Number(initialBoxes || 0) * ppb + Number(initialPackets || 0))
          )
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
      category: (category || 'OTHER').trim().toUpperCase(),
      hsn: (hsn || '').trim(),
      mrp: Number(mrp),
      boxRate: Number(boxRate),
      piecesPerBox: ppb,
      gstRate: Number(gstRate ?? 5),
      defaultFree: Number(defaultFree ?? 0),
      stockPieces: computedStockPieces,
      lowStockThresholdPieces: Number(lowStockThresholdPieces ?? 24),
    });

    if (computedStockPieces > 0) {
      const disp = hasBoxesOrPackets
        ? `${Number(initialBoxes || 0)} B + ${Number(initialPackets || 0)} P`
        : `${initialStockQty} ${initialStockUnit}`;
      await StockLog.create({
        itemId: item._id,
        itemName: item.name,
        type: 'IN',
        piecesChanged: computedStockPieces,
        displayQty: disp,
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

// Add or adjust stock (supports Boxes + Packets simultaneously, or legacy qty + unit)
router.post('/:id/stock', async (req, res, next) => {
  try {
    const {
      boxes = 0,
      packets = 0,
      qty,
      unit = 'B',
      type = 'IN',
      reason = 'Manual Restock',
    } = req.body;
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const ppb = Math.max(1, item.piecesPerBox);
    const numBoxes = Math.max(0, Number(boxes) || 0);
    const numPackets = Math.max(0, Number(packets) || 0);

    let piecesDelta = 0;
    let displayQty = '';

    if (numBoxes > 0 || numPackets > 0) {
      piecesDelta = Math.round(numBoxes * ppb + numPackets);
      const parts = [];
      if (numBoxes > 0) parts.push(`${numBoxes} B`);
      if (numPackets > 0) parts.push(`${numPackets} P`);
      displayQty = parts.join(' + ');
    } else {
      const numericQty = Number(qty);
      if (!Number.isFinite(numericQty) || numericQty <= 0) {
        return res
          .status(400)
          .json({ error: 'Enter at least 1 Box or 1 Packet' });
      }
      piecesDelta = Math.round(unit === 'B' ? numericQty * ppb : numericQty);
      displayQty = `${numericQty} ${unit}`;
    }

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
      displayQty,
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
