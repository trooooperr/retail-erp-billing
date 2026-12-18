import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Printer, Search, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { api } from '../api';
import {
  computeLinePreview,
  formatCurrency,
  formatDateTime,
  formatStock,
  round2,
} from '../utils/format';

export default function CreateInvoiceView({ settings, onInvoiceCreated, onCancel }) {
  const [dealers, setDealers] = useState([]);
  const [items, setItems] = useState([]);

  // Dealer selection
  const [dealerQuery, setDealerQuery] = useState('');
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [dealerDropdownOpen, setDealerDropdownOpen] = useState(false);

  // Invoice header
  const [dueDate, setDueDate] = useState('');
  const [dueDays, setDueDays] = useState('');
  const [nowTime, setNowTime] = useState(new Date());

  function handleDueDaysChange(val) {
    const clean = val.replace(/\D/g, '');
    setDueDays(clean);
    if (clean === '') {
      setDueDate('');
      return;
    }
    const days = Number(clean);
    const target = new Date();
    target.setDate(target.getDate() + days);
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    setDueDate(`${yyyy}-${mm}-${dd}`);
  }

  function handleDueDateChange(val) {
    setDueDate(val);
    if (!val) {
      setDueDays('');
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const picked = new Date(`${val}T00:00:00`);
    const diffDays = Math.round((picked - today) / (1000 * 60 * 60 * 24));
    setDueDays(diffDays >= 0 ? String(diffDays) : '');
  }

  // Line items
  const [lines, setLines] = useState([]);
  const [productQuery, setProductQuery] = useState('');
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [stockPopup, setStockPopup] = useState(null);

  useEffect(() => {
    Promise.all([api.getDealers(), api.getItems()])
      .then(([d, it]) => {
        setDealers(d);
        setItems(it);
      })
      .catch((err) => setError(err.message));

    const timer = setInterval(() => setNowTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const filteredDealers = dealers.filter((d) => {
    const q = dealerQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      (d.phone || '').toLowerCase().includes(q) ||
      (d.gstNumber || '').toLowerCase().includes(q)
    );
  });

  // Search anywhere in product name (start, middle, or end) or HSN
  const filteredItems = items.filter((it) => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      it.name.toLowerCase().includes(q) || (it.hsn || '').toLowerCase().includes(q)
    );
  });

  function addProductLine(item) {
    const stock = Number(item.stockPieces || 0);
    const ppb = Math.max(1, Number(item.piecesPerBox) || 1);
    const freeUnits = Number(item.defaultFree ?? 0);

    if (stock <= 0 || stock < 1 + freeUnits) {
      setStockPopup({
        name: item.name,
        stockText: formatStock(stock, ppb),
        reason: 'This item is out of stock and cannot be added to the invoice.',
      });
      setProductDropdownOpen(false);
      return;
    }

    const defaultUnit = stock >= ppb + freeUnits ? 'B' : 'P';

    setLines((prev) => [
      ...prev,
      {
        uid: `${item._id}-${Date.now()}-${Math.random()}`,
        item,
        qty: 1,
        unit: defaultUnit,
        free: freeUnits,
        discountPercent: 0,
      },
    ]);
    setProductQuery('');
    setProductDropdownOpen(false);
  }

  function updateLine(uid, patch) {
    setLines((prev) =>
      prev.map((l) => (l.uid === uid ? { ...l, ...patch } : l))
    );
  }

  function removeLine(uid) {
    setLines((prev) => prev.filter((l) => l.uid !== uid));
  }

  // Totals
  const computedLines = lines.map((l) => ({
    ...l,
    calc: computeLinePreview({
      item: l.item,
      qty: l.qty,
      unit: l.unit,
      free: l.free,
      discountPercent: l.discountPercent,
    }),
  }));

  const subTotal = round2(
    computedLines.reduce((sum, l) => sum + l.calc.taxableAmount, 0)
  );
  const sgstPayable = round2(
    computedLines.reduce((sum, l) => sum + l.calc.sgstAmount, 0)
  );
  const cgstPayable = round2(
    computedLines.reduce((sum, l) => sum + l.calc.cgstAmount, 0)
  );
  const grandTotal = round2(
    computedLines.reduce((sum, l) => sum + l.calc.lineTotal, 0)
  );

  const previewInvoiceNumber = settings
    ? `${settings.invoicePrefix || ''}${String(
        settings.nextInvoiceNumber || 1
      ).padStart(settings.invoiceNumberPadding || 4, '0')}`
    : 'Auto';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!selectedDealer) {
      setError('Please search and select a Dealer first.');
      return;
    }
    if (lines.length === 0) {
      setError('Please add at least one product to the invoice.');
      return;
    }

    for (const l of lines) {
      const ppb = Math.max(1, Number(l.item.piecesPerBox) || 1);
      const needed =
        (l.unit === 'B' ? Number(l.qty || 0) * ppb : Number(l.qty || 0)) +
        Number(l.free || 0);
      const avail = Number(l.item.stockPieces || 0);
      if (needed > avail) {
        setStockPopup({
          name: l.item.name,
          stockText: formatStock(avail, ppb),
          reason: `Requested ${needed} P exceeds available stock.`,
        });
        return;
      }
    }

    try {
      setSubmitting(true);
      const res = await api.createInvoice({
        dealerId: selectedDealer._id,
        dueDate: dueDate || null,
        items: lines.map((l) => ({
          itemId: l.item._id,
          qty: Number(l.qty),
          unit: l.unit,
          free: Number(l.free || 0),
          discountPercent: Number(l.discountPercent || 0),
        })),
      });
      onInvoiceCreated(res.invoice, res.lowStockTriggered);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Create Sales Invoice
          </h1>
          <p className="text-sm text-slate-500">
            Select a dealer, add products in Piece (P) or Box (B), and save to print
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            {submitting ? 'Generating...' : 'Save & Print Invoice'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Top Grid: Dealer Selection (Left) & Invoice Meta (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bill To (Dealer) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Bill To (Dealer)
            </h2>
            {selectedDealer && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDealer(null);
                  setDealerQuery('');
                }}
                className="text-xs text-blue-600 hover:underline"
              >
                Change Dealer
              </button>
            )}
          </div>

          {!selectedDealer ? (
            <div className="relative">
              <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={dealerQuery}
                  onFocus={() => setDealerDropdownOpen(true)}
                  onChange={(e) => {
                    setDealerQuery(e.target.value);
                    setDealerDropdownOpen(true);
                  }}
                  placeholder="Search dealer by name, phone, or GSTIN..."
                  className="w-full text-sm outline-none"
                />
              </div>

              {dealerDropdownOpen && (
                <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {filteredDealers.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-400">
                      No matching dealers. Add dealers in the Dealers tab first.
                    </div>
                  ) : (
                    filteredDealers.map((d) => (
                      <button
                        type="button"
                        key={d._id}
                        onClick={() => {
                          setSelectedDealer(d);
                          setDealerDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-blue-50 transition-colors"
                      >
                        <p className="text-sm font-medium text-slate-900">{d.name}</p>
                        <p className="text-xs text-slate-500">
                          {d.phone || 'No phone'} • GST: {d.gstNumber || 'N/A'}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-semibold text-slate-900">
                  {selectedDealer.name}
                </span>
              </div>
              <p className="text-xs text-slate-600">{selectedDealer.address || '—'}</p>
              <p className="text-xs text-slate-600">
                Phone: <strong>{selectedDealer.phone || '—'}</strong> • GSTIN:{' '}
                <strong>{selectedDealer.gstNumber || '—'}</strong>
              </p>
            </div>
          )}
        </div>

        {/* Invoice Details */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Invoice Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Invoice Number (Auto)
              </label>
              <input
                type="text"
                readOnly
                value={previewInvoiceNumber}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Due in (Days)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={dueDays}
                onChange={(e) => handleDueDaysChange(e.target.value)}
                placeholder="e.g. 7, 15, 30"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Due Date (Calendar)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => handleDueDateChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="text-xs text-slate-500">
            Date &amp; Time (Auto at creation):{' '}
            <strong className="text-slate-700">{formatDateTime(nowTime)}</strong>
          </div>
        </div>
      </div>

      {/* Product Search & Line Items */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">Invoice Items</h2>

          {/* Product Search Dropdown */}
          <div className="relative w-full sm:w-[540px] lg:w-[640px]">
            <div className="flex items-center gap-2 border border-blue-300 bg-blue-50/40 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500">
              <Plus className="w-4 h-4 text-blue-600" />
              <input
                type="text"
                value={productQuery}
                onFocus={() => setProductDropdownOpen(true)}
                onChange={(e) => {
                  setProductQuery(e.target.value);
                  setProductDropdownOpen(true);
                }}
                placeholder="Search item (type any part of name or HSN)..."
                className="w-full text-sm bg-transparent outline-none"
              />
            </div>

            {productDropdownOpen && (
              <div className="absolute right-0 z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto divide-y divide-slate-100">
                {filteredItems.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-400">
                    No matching products found.
                  </div>
                ) : (
                  filteredItems.map((it) => (
                    <button
                      type="button"
                      key={it._id}
                      onClick={() => addProductLine(it)}
                      className="w-full text-left px-4 py-2.5 hover:bg-blue-50 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <p className="text-sm font-medium text-slate-900 break-words">
                          {it.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {it.hsn ? `HSN: ${it.hsn} • ` : ''}MRP: ₹{it.mrp} •{' '}
                          {it.piecesPerBox} P/Box • GST: {it.gstRate}%
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-slate-900">
                          ₹{formatCurrency(it.boxRate)} / B
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Stock: {it.stockPieces} P
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 font-medium">Sn</th>
                <th className="px-3 py-2.5 font-medium">Product</th>
                <th className="px-3 py-2.5 font-medium">HSN</th>
                <th className="px-3 py-2.5 font-medium text-right">MRP</th>
                <th className="px-3 py-2.5 font-medium">Qty &amp; Unit</th>
                <th className="px-3 py-2.5 font-medium">Free</th>
                <th className="px-3 py-2.5 font-medium text-right">Rate</th>
                <th className="px-3 py-2.5 font-medium">Dis %</th>
                <th className="px-3 py-2.5 font-medium text-right">SGST/CGST</th>
                <th className="px-3 py-2.5 font-medium text-right">Amount</th>
                <th className="px-3 py-2.5 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {computedLines.length === 0 ? (
                <tr>
                  <td colSpan="11" className="px-4 py-8 text-center text-slate-400">
                    Search and add products above to build this invoice.
                  </td>
                </tr>
              ) : (
                computedLines.map((line, idx) => (
                  <tr key={line.uid} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-900 min-w-[180px]">
                      {line.item.name}
                      <div className="text-[11px] text-slate-400">
                        1 Box = {line.item.piecesPerBox} P
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">
                      {line.item.hsn}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                      ₹{formatCurrency(line.item.mrp)}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={line.qty}
                          onChange={(e) =>
                            updateLine(line.uid, { qty: e.target.value })
                          }
                          className="w-16 px-2 py-1 border border-slate-300 rounded text-xs tabular-nums"
                        />
                        <div className="inline-flex rounded border border-slate-300 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateLine(line.uid, { unit: 'B' })}
                            className={`px-2 py-1 text-xs font-semibold ${
                              line.unit === 'B'
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() => updateLine(line.uid, { unit: 'P' })}
                            className={`px-2 py-1 text-xs font-semibold ${
                              line.unit === 'P'
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            P
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        min="0"
                        value={line.free}
                        onChange={(e) =>
                          updateLine(line.uid, { free: e.target.value })
                        }
                        className="w-14 px-2 py-1 border border-slate-300 rounded text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-medium text-slate-800">
                      ₹{formatCurrency(line.item.boxRate)}
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={line.discountPercent}
                        onChange={(e) =>
                          updateLine(line.uid, { discountPercent: e.target.value })
                        }
                        className="w-14 px-2 py-1 border border-slate-300 rounded text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                      {line.calc.sgstPercent}% + {line.calc.cgstPercent}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                      ₹{formatCurrency(line.calc.lineTotal)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeLine(line.uid)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Summary */}
        <div className="flex justify-end">
          <div className="w-full sm:w-80 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Sub Total (Excl. GST)</span>
              <span className="tabular-nums font-medium">
                ₹{formatCurrency(subTotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>SGST Payable</span>
              <span className="tabular-nums font-medium">
                ₹{formatCurrency(sgstPayable)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>CGST Payable</span>
              <span className="tabular-nums font-medium">
                ₹{formatCurrency(cgstPayable)}
              </span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-bold text-slate-900">
              <span>Grand Total</span>
              <span className="tabular-nums">₹{formatCurrency(grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock / Out-of-Stock Popup Modal */}
      {stockPopup && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Low / Insufficient Stock
                  </h3>
                  <p className="text-xs text-slate-500">{stockPopup.reason}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStockPopup(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">Item Name</span>
                <span className="font-semibold text-slate-900">{stockPopup.name}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Current Stock</span>
                <span className="font-bold text-red-600">{stockPopup.stockText}</span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStockPopup(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
