import React, { useEffect, useState } from 'react';
import { Search, Printer, Trash2, Plus } from 'lucide-react';
import { api } from '../api';
import { formatCurrency, formatDateTime, formatDate } from '../utils/format';

export default function InvoicesView({ onNavigate, onViewInvoice }) {
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadInvoices(q = search) {
    try {
      setLoading(true);
      const data = await api.getInvoices(q);
      setInvoices(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => loadInvoices(search), 200);
    return () => clearTimeout(timer);
  }, [search]);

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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Sales Invoices</h1>
          <p className="text-sm text-slate-500">
            View, reprint, or manage all generated GST invoices
          </p>
        </div>
        <button
          onClick={() => onNavigate('create-invoice')}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" />
          New Invoice
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-2">
        <Search className="w-4 h-4 text-slate-400 ml-1" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by invoice number or dealer name..."
          className="w-full text-sm outline-none text-slate-800 placeholder:text-slate-400"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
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
