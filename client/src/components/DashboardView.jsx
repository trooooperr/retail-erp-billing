import React, { useEffect, useState } from 'react';
import {
  IndianRupee,
  FileText,
  AlertTriangle,
  TrendingUp,
  Printer,
  RefreshCw,
  CalendarRange,
} from 'lucide-react';
import { api } from '../api';
import { formatCurrency, formatDateTime, formatStock } from '../utils/format';

export default function DashboardView({ onNavigate, onViewInvoice }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sales Report state
  const [reportRange, setReportRange] = useState('week'); // 'week' | 'month' | 'custom'
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  async function loadStats() {
    try {
      setLoading(true);
      setError('');
      const [statsData, reportData] = await Promise.all([
        api.getStats(),
        api.getSalesReport({ range: reportRange, fromDate: reportFrom, toDate: reportTo }),
      ]);
      setStats(statsData);
      setReport(reportData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadReport(range = reportRange, fromDate = reportFrom, toDate = reportTo) {
    if (range === 'custom' && (!fromDate || !toDate)) return;
    try {
      setReportLoading(true);
      const data = await api.getSalesReport({ range, fromDate, toDate });
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setReportLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    if (reportRange !== 'custom' || (reportFrom && reportTo)) {
      loadReport(reportRange, reportFrom, reportTo);
    }
  }, [reportRange, reportFrom, reportTo]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 rounded-lg" />
            <div className="h-4 w-72 bg-slate-200/70 rounded-lg" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-24 bg-slate-200 rounded-lg" />
            <div className="h-9 w-28 bg-slate-200 rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="w-8 h-8 rounded-lg bg-slate-100" />
              </div>
              <div className="h-7 w-32 bg-slate-200 rounded" />
              <div className="h-3 w-20 bg-slate-100 rounded" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-xl p-5 space-y-4">
            <div className="h-4 w-36 bg-slate-200 rounded" />
            {[1, 2, 3, 4, 5].map((r) => (
              <div key={r} className="h-10 bg-slate-100 rounded-lg" />
            ))}
          </div>
          <div className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-3">
              <div className="h-4 w-32 bg-slate-200 rounded" />
              {[1, 2, 3].map((r) => (
                <div key={r} className="h-10 bg-slate-100 rounded-lg" />
              ))}
            </div>
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-3">
              <div className="h-4 w-36 bg-slate-200 rounded" />
              {[1, 2, 3].map((r) => (
                <div key={r} className="h-10 bg-slate-100 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      </div>
    );
  }

  const s = stats?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Business Overview
          </h1>
          <p className="text-sm text-slate-500">
            Sales overview, printed invoices, and daily stock reductions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadStats}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={() => onNavigate('create-invoice')}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-sm"
          >
            + New Bill
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Today&apos;s Sales
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
            ₹{formatCurrency(s.todaySales)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {s.todayInvoices || 0} invoice(s) today
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              This Month
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
            ₹{formatCurrency(s.monthSales)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {s.monthInvoices || 0} invoice(s) this month
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Sales
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
              <FileText className="w-4 h-4 text-indigo-600" />
            </div>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
            ₹{formatCurrency(s.allTimeSales)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {s.allTimeInvoices || 0} invoices • {s.totalDealers || 0} dealers
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Low Stock Alerts
            </span>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                s.lowStockCount > 0 ? 'bg-amber-50' : 'bg-slate-100'
              }`}
            >
              <AlertTriangle
                className={`w-4 h-4 ${
                  s.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-400'
                }`}
              />
            </div>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
            {s.lowStockCount || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Out of {s.totalItems || 0} total products
          </p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Invoices */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Latest Transactions
            </h2>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-medium">Txn No</th>
                  <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                  <th className="px-4 py-3 font-medium">Dealer</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats?.recentInvoices?.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-8 text-center text-slate-400">
                      No invoices created yet. Click &quot;+ New Bill&quot; to start.
                    </td>
                  </tr>
                ) : (
                  stats?.recentInvoices?.map((inv) => (
                    <tr key={inv._id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                        {formatDateTime(inv.invoiceDate)}
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">
                        {inv.dealer?.name}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                        ₹{formatCurrency(inv.grandTotal)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => onViewInvoice(inv._id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-xs font-semibold text-blue-600 hover:bg-blue-100"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock + Daily Reduction */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Low Stock Products
              </h2>
              <button
                onClick={() => onNavigate('stock')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Manage Stock
              </button>
            </div>
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {stats?.lowStockItems?.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-400">
                  All products have sufficient stock.
                </p>
              ) : (
                stats?.lowStockItems?.map((item) => (
                  <div
                    key={item._id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-400">HSN: {item.hsn}</p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold px-2 py-1 rounded bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
                      {formatStock(item.stockPieces, item.piecesPerBox)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Daily Stock Reduction
              </h2>
              <button
                onClick={() => onNavigate('stock')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Full Logs
              </button>
            </div>
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {stats?.dailyStockReduction?.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-400">
                  No stock reductions recorded yet.
                </p>
              ) : (
                stats?.dailyStockReduction?.slice(0, 8).map((row, idx) => (
                  <div
                    key={`${row.date}-${row.itemName}-${idx}`}
                    className="px-4 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">
                        {row.itemName}
                      </p>
                      <p className="text-slate-400">{row.date}</p>
                    </div>
                    <span className="font-semibold text-red-600 tabular-nums">
                      -{row.piecesReduced} P
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sales Report Section (Week / Month / Custom Date Range) */}
      <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Sales Report
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {[
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'custom', label: 'Custom Range' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportRange(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    reportRange === opt.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {reportRange === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={reportFrom}
                  onChange={(e) => setReportFrom(e.target.value)}
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={reportTo}
                  onChange={(e) => setReportTo(e.target.value)}
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>
        </div>

        <div className="p-5 space-y-5">
          {reportLoading ? (
            <div className="text-xs text-slate-400 py-6 text-center">
              Loading sales report...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">
                    Total Sales
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    ₹{formatCurrency(report?.totals?.totalSales)}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">
                    Invoices Count
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {report?.totals?.invoiceCount || 0}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">
                    Taxable (Excl. GST)
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    ₹{formatCurrency(report?.totals?.totalSubTotal)}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">
                    Total GST (SGST+CGST)
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    ₹{formatCurrency((report?.totals?.totalSgst || 0) + (report?.totals?.totalCgst || 0))}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    Day-wise Sales Breakdown
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {!report?.dailyBreakdown?.length ? (
                      <p className="px-4 py-5 text-center text-xs text-slate-400">
                        No sales in this period.
                      </p>
                    ) : (
                      report.dailyBreakdown.map((d) => (
                        <div
                          key={d.date}
                          className="px-4 py-2.5 flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-slate-700">{d.date}</span>
                          <span className="text-slate-500">{d.invoices} bill(s)</span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            ₹{formatCurrency(d.sales)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    Top Dealers in Selected Period
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {!report?.dealerBreakdown?.length ? (
                      <p className="px-4 py-5 text-center text-xs text-slate-400">
                        No dealer sales in this period.
                      </p>
                    ) : (
                      report.dealerBreakdown.map((d) => (
                        <div
                          key={d.dealerName}
                          className="px-4 py-2.5 flex items-center justify-between text-xs gap-2"
                        >
                          <span className="font-medium text-slate-700 truncate">
                            {d.dealerName}
                          </span>
                          <span className="text-slate-500 shrink-0">
                            {d.invoices} bill(s)
                          </span>
                          <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                            ₹{formatCurrency(d.sales)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
