import express from 'express';
import { Invoice } from '../models/Invoice.js';
import { Item } from '../models/Item.js';
import { Dealer } from '../models/Dealer.js';
import { StockLog } from '../models/StockLog.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      invoiceSummaryAgg,
      dailySales,
      recentInvoices,
      totalDealers,
      totalItems,
      lowStockItems,
      dailyStockReduction,
    ] = await Promise.all([
      Invoice.aggregate([
        {
          $facet: {
            allTime: [
              { $group: { _id: null, totalSales: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
            ],
            today: [
              { $match: { invoiceDate: { $gte: startOfToday } } },
              { $group: { _id: null, totalSales: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
            ],
            month: [
              { $match: { invoiceDate: { $gte: startOfMonth } } },
              { $group: { _id: null, totalSales: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
            ],
          },
        },
      ]),
      Invoice.aggregate([
        { $match: { invoiceDate: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$invoiceDate' },
            },
            sales: { $sum: '$grandTotal' },
            invoices: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 14 },
      ]),
      Invoice.find()
        .sort({ invoiceDate: -1, createdAt: -1 })
        .limit(8)
        .select('invoiceNumber invoiceDate dealer.name grandTotal items')
        .lean(),
      Dealer.countDocuments(),
      Item.countDocuments(),
      Item.find({
        $expr: { $lte: ['$stockPieces', '$lowStockThresholdPieces'] },
      })
        .select('name hsn stockPieces piecesPerBox lowStockThresholdPieces')
        .lean(),
      StockLog.aggregate([
        { $match: { type: 'OUT', createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              itemName: '$itemName',
            },
            piecesReduced: { $sum: { $abs: '$piecesChanged' } },
          },
        },
        { $sort: { '_id.date': -1, piecesReduced: -1 } },
        { $limit: 30 },
      ]),
    ]);

    const facet = invoiceSummaryAgg[0] || {};
    const allTimeAgg = facet.allTime || [];
    const todayAgg = facet.today || [];
    const monthAgg = facet.month || [];

    res.json({
      summary: {
        allTimeSales: allTimeAgg[0]?.totalSales || 0,
        allTimeInvoices: allTimeAgg[0]?.count || 0,
        todaySales: todayAgg[0]?.totalSales || 0,
        todayInvoices: todayAgg[0]?.count || 0,
        monthSales: monthAgg[0]?.totalSales || 0,
        monthInvoices: monthAgg[0]?.count || 0,
        totalDealers,
        totalItems,
        lowStockCount: lowStockItems.length,
      },
      lowStockItems,
      dailySales,
      recentInvoices,
      dailyStockReduction: dailyStockReduction.map((d) => ({
        date: d._id.date,
        itemName: d._id.itemName,
        piecesReduced: d.piecesReduced,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/report', async (req, res, next) => {
  try {
    const { range = 'week', fromDate = '', toDate = '' } = req.query;
    const now = new Date();
    const todayIST = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

    let start;
    let end = new Date(`${todayIST}T23:59:59.999+05:30`);

    if (range === 'custom' && fromDate && toDate) {
      start = new Date(`${fromDate}T00:00:00.000+05:30`);
      end = new Date(`${toDate}T23:59:59.999+05:30`);
    } else if (range === 'month') {
      const [y, m] = todayIST.split('-');
      start = new Date(`${y}-${m}-01T00:00:00.000+05:30`);
    } else {
      // Default: last 7 days (week)
      const weekAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
      const weekAgoIST = weekAgo.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      start = new Date(`${weekAgoIST}T00:00:00.000+05:30`);
    }

    const matchStage = { invoiceDate: { $gte: start, $lte: end } };

    const [totalsAgg, dailyBreakdown, dealerBreakdown] = await Promise.all([
      Invoice.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalSales: { $sum: '$grandTotal' },
            totalSubTotal: { $sum: '$subTotal' },
            totalSgst: { $sum: '$sgstPayable' },
            totalCgst: { $sum: '$cgstPayable' },
            invoiceCount: { $sum: 1 },
          },
        },
      ]),
      Invoice.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$invoiceDate',
                timezone: 'Asia/Kolkata',
              },
            },
            sales: { $sum: '$grandTotal' },
            invoices: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
      ]),
      Invoice.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$dealer.name',
            sales: { $sum: '$grandTotal' },
            invoices: { $sum: 1 },
          },
        },
        { $sort: { sales: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const t = totalsAgg[0] || {
      totalSales: 0,
      totalSubTotal: 0,
      totalSgst: 0,
      totalCgst: 0,
      invoiceCount: 0,
    };

    res.json({
      range,
      startDate: start,
      endDate: end,
      totals: t,
      dailyBreakdown: dailyBreakdown.map((d) => ({
        date: d._id,
        sales: d.sales,
        invoices: d.invoices,
      })),
      dealerBreakdown: dealerBreakdown.map((d) => ({
        dealerName: d._id || 'Unknown',
        sales: d.sales,
        invoices: d.invoices,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/stock-logs', async (req, res, next) => {
  try {
    const { type, date, limit = 100 } = req.query;
    const query = {};
    if (type && ['IN', 'OUT', 'ADJUSTMENT'].includes(type)) {
      query.type = type;
    }
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      query.createdAt = { $gte: start, $lte: end };
    }
    const logs = await StockLog.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(300, Number(limit) || 100))
      .lean();
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

export default router;
