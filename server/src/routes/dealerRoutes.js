import express from 'express';
import { Dealer } from '../models/Dealer.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: regex }, { phone: regex }, { gstNumber: regex }];
    }
    const dealers = await Dealer.find(query).sort({ name: 1 }).lean();
    res.json(dealers);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const dealer = await Dealer.create(req.body);
    res.status(201).json(dealer);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const dealer = await Dealer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!dealer) return res.status(404).json({ error: 'Dealer not found' });
    res.json(dealer);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const dealer = await Dealer.findByIdAndDelete(req.params.id);
    if (!dealer) return res.status(404).json({ error: 'Dealer not found' });
    res.json({ message: 'Dealer deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
