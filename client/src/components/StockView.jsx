import React, { useEffect, useState } from 'react';
import { Plus, Minus, RefreshCw } from 'lucide-react';
import { api } from '../api';
import { formatDateTime, formatStock } from '../utils/format';

export default function StockView() {
  const [items, setItems] = useState([]);
  const [logs, setLogs] = useState([]);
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
        className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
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

      {/* Current Stock & Daily Movement Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Current Stock */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Current Product Stock
            </h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
            {items.map((item) => {
              const isLow = item.stockPieces <= item.lowStockThresholdPieces;
              return (
                <div
                  key={item._id}
                  className="px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      Alert below: {item.lowStockThresholdPieces} P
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
            })}
          </div>
        </div>

        {/* Daily Stock Logs */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Stock Movement &amp; Daily Reduction Log
            </h2>
            <div className="flex items-center gap-2">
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

          <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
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
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-6 text-center text-slate-400">
                      No stock movements found.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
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
