import React, { useEffect, useState } from 'react';
import { Search, Printer, Trash2, Plus, X } from 'lucide-react';
import { api } from '../api';
import { formatCurrency, formatDateTime, formatDate } from '../utils/format';

export default function InvoicesView({ onNavigate, onViewInvoice }) {
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadInvoices() {
    try {
      setLoading(true);
      const data = await api.getInvoices({ search, fromDate, toDate });
      setInvoices(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => loadInvoices(), 200);
    return () => clearTimeout(timer);
  }, [search, fromDate, toDate]);

  async function handleDelete(id, invNo) {
    if (
      !window.confirm(
        `Delete invoice ${invNo}? This will restore the deducted stock back to inventory.`
      )
    ) {
      return;
    }
    try {
      await api.deleteInvoice(id);
      await loadInvoices();
    } catch (err) {
      alert(err.message);
    }
  }

  const totalAmount = invoices.reduce((s, inv) => s + Number(inv.grandTotal || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Sales Invoices</h1>
          <p className="text-sm text-slate-500">
            Search by bill number or dealer name, and filter by date range
          </p>
        </div>
        <button
          onClick={() => onNavigate('create-invoice')}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm"
        >
          <Plus className="w-4 h-4" />
          New Invoice
        </button>
      </div>

      {/* Search & Date Range Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Search Bill Number or Dealer Name
            </label>
            <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by invoice number or dealer name..."
                className="w-full text-sm outline-none text-slate-800 placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus-within:ring-blue-500"
            />
          </div>

          <div className="md:col-span-3 flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {(search || fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFromDate('');
                  setToDate('');
                }}
                className="px-2.5 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1"
                title="Clear filters"
              >
                <X className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
          <span>
            Showing <strong className="text-slate-800">{invoices.length}</strong>{' '}
            invoice(s)
          </span>
          <span>
            Filtered Total:{' '}
            <strong className="text-slate-900 tabular-nums">
              ₹{formatCurrency(totalAmount)}
            </strong>
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice No</th>
                <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                <th className="px-4 py-3 font-medium">Due Date</th>
                <th className="px-4 py-3 font-medium">Dealer</th>
                <th className="px-4 py-3 font-medium text-right">Items</th>
                <th className="px-4 py-3 font-medium text-right">Grand Total</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDateTime(inv.invoiceDate)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {inv.dueDate ? formatDate(inv.dueDate) : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-800">{inv.dealer?.name}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                      {inv.items?.length || 0}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                      ₹{formatCurrency(inv.grandTotal)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                      <button
                        onClick={() => onViewInvoice(inv._id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        View / Print
                      </button>
                      <button
                        onClick={() => handleDelete(inv._id, inv.invoiceNumber)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
