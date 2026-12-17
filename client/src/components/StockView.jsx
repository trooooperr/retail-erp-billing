import React, { useEffect, useState } from 'react';
import { Plus, Minus, RefreshCw, Search } from 'lucide-react';
import { api } from '../api';
import { formatDateTime, formatStock } from '../utils/format';

export default function StockView() {
  const [items, setItems] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stockSearch, setStockSearch] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedItemId, setSelectedItemId] = useState('');
  const [boxes, setBoxes] = useState('');
  const [packets, setPackets] = useState('');
  const [adjType, setAdjType] = useState('IN');
  const [reason, setReason] = useState('Stock Purchase');

  async function loadAll() {
    try {
      setLoading(true);
      const [itemsData, logsData] = await Promise.all([
        api.getItems(),
        api.getStockLogs({ type: filterType, date: filterDate }),
      ]);
      setItems(itemsData);
      setLogs(logsData);
      if (!selectedItemId && itemsData.length > 0) {
        setSelectedItemId(itemsData[0]._id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [filterType, filterDate]);

  async function handleStockSubmit(e) {
    e.preventDefault();
    if (!selectedItemId) return;
    if (!Number(boxes) && !Number(packets)) {
      alert('Please enter at least 1 Box or 1 Packet');
      return;
    }
    try {
      await api.adjustStock(selectedItemId, {
        boxes: Number(boxes || 0),
        packets: Number(packets || 0),
        type: adjType,
        reason,
      });
      setBoxes('');
      setPackets('');
      await loadAll();
    } catch (err) {
      alert(err.message);
    }
  }

  const filteredItems = items.filter((item) => {
    const q = stockSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.hsn || '').toLowerCase().includes(q)
    );
  });

  const filteredLogs = logs.filter((log) => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (log.itemName || '').toLowerCase().includes(q) ||
      (log.reason || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Stock &amp; Daily Reduction Logs
          </h1>
          <p className="text-sm text-slate-500">
            Track current stock, add new stock, and monitor daily stock reductions
          </p>
        </div>
        <button
          onClick={loadAll}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Quick Stock Update Form */}
      <form
        onSubmit={handleStockSubmit}
        className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end shadow-sm"
      >
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Product
          </label>
          <select
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {items.map((it) => (
              <option key={it._id} value={it._id}>
                {it.name} ({formatStock(it.stockPieces, it.piecesPerBox)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Action
          </label>
          <select
            value={adjType}
            onChange={(e) => setAdjType(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="IN">Add Stock (+)</option>
            <option value="OUT">Reduce Stock (-)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Boxes (B) &amp; Packets (P)
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="number"
              min="0"
              value={boxes}
              onChange={(e) => setBoxes(e.target.value)}
              placeholder="Boxes"
              className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg outline-none"
            />
            <input
              type="number"
              min="0"
              value={packets}
              onChange={(e) => setPackets(e.target.value)}
              placeholder="Pkts"
              className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Reason
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none"
          />
        </div>

        <button
          type="submit"
          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg ${
            adjType === 'IN'
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-red-600 hover:bg-red-700'
          }`}
        >
          {adjType === 'IN' ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
          Update
        </button>
      </form>

      {/* Current Stock (Top) & Daily Movement Logs (Below) */}
      <div className="space-y-6">
        {/* Current Stock */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Current Product Stock ({filteredItems.length})
            </h2>
            <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-1.5 w-full sm:w-80 focus-within:ring-2 focus-within:ring-blue-500">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search product or HSN..."
                className="w-full text-xs outline-none text-slate-800 placeholder:text-slate-400"
              />
            </div>
          </div>
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-scroll visible-scrollbar">
            {filteredItems.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-400">
                No matching products found.
              </p>
            ) : (
              filteredItems.map((item) => {
                const isLow = item.stockPieces <= item.lowStockThresholdPieces;
                return (
                  <div
                    key={item._id}
                    className="px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {item.hsn ? `HSN: ${item.hsn} • ` : ''}Alert below:{' '}
                        {item.lowStockThresholdPieces} P
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded tabular-nums ${
                        isLow
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {formatStock(item.stockPieces, item.piecesPerBox)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Daily Stock Logs (Below) */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Stock Movement &amp; Daily Reduction Log ({filteredLogs.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2.5 py-1.5 w-48 sm:w-64 focus-within:ring-2 focus-within:ring-blue-500">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search log by item or invoice..."
                  className="w-full text-xs outline-none text-slate-800 placeholder:text-slate-400"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
              >
                <option value="">All Types</option>
                <option value="OUT">Reduced (OUT)</option>
                <option value="IN">Added (IN)</option>
              </select>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-scroll visible-scrollbar">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Date &amp; Time</th>
                  <th className="px-4 py-2.5 font-medium">Product</th>
                  <th className="px-4 py-2.5 font-medium">Reason</th>
                  <th className="px-4 py-2.5 font-medium text-right">Change</th>
                  <th className="px-4 py-2.5 font-medium text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-6 text-center text-slate-400">
                      Loading logs...
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-6 text-center text-slate-400">
                      No stock movements found.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {log.itemName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{log.reason}</td>
                      <td
                        className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                          log.piecesChanged < 0 ? 'text-red-600' : 'text-emerald-600'
                        }`}
                      >
                        {log.piecesChanged > 0 ? `+${log.piecesChanged}` : log.piecesChanged} P
                        {log.displayQty ? ` (${log.displayQty})` : ''}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                        {log.newStockPieces} P
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
