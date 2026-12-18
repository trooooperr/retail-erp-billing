import React, { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, PackagePlus } from 'lucide-react';
import { api } from '../api';
import { formatCurrency, formatStock } from '../utils/format';

const CATEGORY_ORDER = [
  'RUSK',
  'PUFF',
  'NOODLES',
  'BISCUIT 5/-',
  'BISCUIT 10/-',
  'BISCUIT 20/-',
  'CAKE 10/-',
  'CANDY',
  'OTHER',
];

const CATEGORY_BADGE = {
  RUSK: 'bg-sky-50 text-sky-800 border-sky-200',
  PUFF: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  NOODLES: 'bg-amber-50 text-amber-800 border-amber-200',
  'BISCUIT 5/-': 'bg-lime-50 text-lime-800 border-lime-200',
  'BISCUIT 10/-': 'bg-blue-50 text-blue-800 border-blue-200',
  'BISCUIT 20/-': 'bg-yellow-50 text-yellow-800 border-yellow-200',
  'CAKE 10/-': 'bg-orange-50 text-orange-800 border-orange-200',
  CANDY: 'bg-teal-50 text-teal-800 border-teal-200',
};

const EMPTY_ITEM = {
  name: '',
  category: 'RUSK',
  hsn: '',
  mrp: '',
  boxRate: '',
  piecesPerBox: '1',
  gstRate: '5',
  defaultFree: '0',
  initialBoxes: '0',
  initialPackets: '0',
  lowStockThresholdPieces: '24',
};

export default function ItemsView() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ITEM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Quick stock modal
  const [stockModalItem, setStockModalItem] = useState(null);
  const [stockBoxes, setStockBoxes] = useState('');
  const [stockPackets, setStockPackets] = useState('');
  const [stockReason, setStockReason] = useState('Manual Restock');

  async function loadItems(q = search) {
    try {
      setLoading(true);
      const data = await api.getItems(q);
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => loadItems(search), 200);
    const availableCategories = Array.from(
    new Set([
      ...CATEGORY_ORDER.filter((c) => items.some((it) => (it.category || 'OTHER') === c)),
      ...items.map((it) => it.category || 'OTHER'),
    ])
  );

  const visibleItems = items.filter((it) =>
    selectedCategory === 'ALL' ? true : (it.category || 'OTHER') === selectedCategory
  );

  const groupedByCategory = availableCategories
    .filter((cat) => selectedCategory === 'ALL' || cat === selectedCategory)
    .map((cat) => ({
      category: cat,
      rows: visibleItems.filter((it) => (it.category || 'OTHER') === cat),
    }))
    .filter((g) => g.rows.length > 0);

  return () => clearTimeout(timer);
  }, [search]);

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_ITEM);
    setError('');
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingId(item._id);
    setForm({
      name: item.name || '',
      category: item.category || 'OTHER',
      hsn: item.hsn || '',
      mrp: String(item.mrp ?? ''),
      boxRate: String(item.boxRate ?? ''),
      piecesPerBox: String(item.piecesPerBox ?? 1),
      gstRate: String(item.gstRate ?? 5),
      defaultFree: String(item.defaultFree ?? 0),
      initialStockQty: String(item.stockPieces ?? 0),
      initialStockUnit: 'P',
      lowStockThresholdPieces: String(item.lowStockThresholdPieces ?? 24),
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      const payload = {
        name: form.name,
        category: (form.category || 'OTHER').trim().toUpperCase(),
        hsn: form.hsn,
        mrp: Number(form.mrp),
        boxRate: Number(form.boxRate),
        piecesPerBox: Math.max(1, Number(form.piecesPerBox) || 1),
        gstRate: Number(form.gstRate ?? 5),
        defaultFree: Number(form.defaultFree ?? 0),
        lowStockThresholdPieces: Number(form.lowStockThresholdPieces ?? 24),
      };

      if (editingId) {
        await api.updateItem(editingId, payload);
      } else {
        payload.initialBoxes = Number(form.initialBoxes || 0);
        payload.initialPackets = Number(form.initialPackets || 0);
        await api.createItem(payload);
      }
      setModalOpen(false);
      await loadItems();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete item "${name}"?`)) return;
    try {
      await api.deleteItem(id);
      await loadItems();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleAddStock(e) {
    e.preventDefault();
    if (!stockModalItem) return;
    try {
      await api.adjustStock(stockModalItem._id, {
        boxes: Number(stockBoxes || 0),
        packets: Number(stockPackets || 0),
        type: 'IN',
        reason: stockReason || 'Manual Restock',
      });
      setStockModalItem(null);
      setStockBoxes('');
      setStockPackets('');
      await loadItems();
    } catch (err) {
      alert(err.message);
    }
  }

  const availableCategories = Array.from(
    new Set([
      ...CATEGORY_ORDER.filter((c) => items.some((it) => (it.category || 'OTHER') === c)),
      ...items.map((it) => it.category || 'OTHER'),
    ])
  );

  const visibleItems = items.filter((it) =>
    selectedCategory === 'ALL' ? true : (it.category || 'OTHER') === selectedCategory
  );

  const groupedByCategory = availableCategories
    .filter((cat) => selectedCategory === 'ALL' || cat === selectedCategory)
    .map((cat) => ({
      category: cat,
      rows: visibleItems.filter((it) => (it.category || 'OTHER') === cat),
    }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Items &amp; Products</h1>
          <p className="text-sm text-slate-500">
            Configure MRP, HSN, Box Rate (GST-inclusive), Pieces per Box, and Stock
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Item
        </button>
      </div>

      {/* Search & Category Filter Pills */}
      <div className="space-y-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-2">
          <Search className="w-4 h-4 text-slate-400 ml-1" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product by name, category, or HSN..."
            className="w-full text-sm outline-none text-slate-800 placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All ({items.length})
          </button>
          {availableCategories.map((cat) => {
            const count = items.filter((it) => (it.category || 'OTHER') === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Category-Wise Items Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-medium">Product Name</th>
                <th className="px-4 py-3 font-medium">HSN</th>
                <th className="px-4 py-3 font-medium text-right">MRP</th>
                <th className="px-4 py-3 font-medium text-right">Box Rate (Incl. GST)</th>
                <th className="px-4 py-3 font-medium text-right">Pcs / Box</th>
                <th className="px-4 py-3 font-medium text-right">1 Pc Rate</th>
                <th className="px-4 py-3 font-medium text-right">GST</th>
                <th className="px-4 py-3 font-medium text-right">Stock</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-slate-400">
                    Loading items...
                  </td>
                </tr>
              ) : groupedByCategory.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-slate-400">
                    No items found. Add your first product!
                  </td>
                </tr>
              ) : (
                groupedByCategory.map((group) => (
                  <React.Fragment key={group.category}>
                    <tr className="bg-slate-50/90 border-y border-slate-200">
                      <td colSpan="9" className="px-4 py-2">
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                              CATEGORY_BADGE[group.category] ||
                              'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {group.category}
                          </span>
                          <span className="text-xs text-slate-500">
                            {group.rows.length} item(s)
                          </span>
                        </div>
                      </td>
                    </tr>
                    {group.rows.map((item) => {
                      const pieceRate = item.boxRate / Math.max(1, item.piecesPerBox);
                      const isLow = item.stockPieces <= item.lowStockThresholdPieces;
                      return (
                        <tr key={item._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {item.name}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-mono text-xs">
                            {item.hsn}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                            ₹{formatCurrency(item.mrp)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-900">
                            ₹{formatCurrency(item.boxRate)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                            {item.piecesPerBox} P
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                            ₹{formatCurrency(pieceRate)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                            {item.gstRate}%
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`inline-block text-xs font-medium px-2 py-0.5 rounded tabular-nums ${
                                isLow
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {formatStock(item.stockPieces, item.piecesPerBox)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setStockModalItem(item);
                                setStockBoxes('');
                                setStockPackets('');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-800"
                              title="Add Stock"
                            >
                              <PackagePlus className="w-3.5 h-3.5" />
                              Stock
                            </button>
                            <button
                              onClick={() => openEdit(item)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-600"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(item._id, item.name)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Item Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2 rounded-lg">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. MARIO BUTTER BISCUIT 40GM*144"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    list="item-categories-list"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value.toUpperCase() })
                    }
                    placeholder="e.g. RUSK"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                  />
                  <datalist id="item-categories-list">
                    {CATEGORY_ORDER.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    HSN Number (Optional, 4-8 digits)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    pattern="\d{4,8}"
                    title="HSN must be 4 to 8 digits"
                    value={form.hsn}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        hsn: e.target.value.replace(/\D/g, '').slice(0, 8),
                      })
                    }
                    placeholder="e.g. 19059020"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    MRP (1 Unit) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                    placeholder="e.g. 5.00"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    GST % (Total) *
                  </label>
                  <select
                    value={form.gstRate}
                    onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  >
                    <option value="0">0% (0% + 0%)</option>
                    <option value="5">5% (2.5% SGST + 2.5% CGST)</option>
                    <option value="12">12% (6% SGST + 6% CGST)</option>
                    <option value="18">18% (9% SGST + 9% CGST)</option>
                    <option value="28">28% (14% SGST + 14% CGST)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Box Rate (Incl. GST) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.boxRate}
                    onChange={(e) => setForm({ ...form, boxRate: e.target.value })}
                    placeholder="e.g. 630"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Packets/Pieces in 1 Box *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.piecesPerBox}
                    onChange={(e) => setForm({ ...form, piecesPerBox: e.target.value })}
                    placeholder="e.g. 144"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Default Free Units
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.defaultFree}
                    onChange={(e) => setForm({ ...form, defaultFree: e.target.value })}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {form.boxRate && form.piecesPerBox && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-600">
                  Calculated 1 Piece Rate:{' '}
                  <strong className="text-slate-900">
                    ₹{formatCurrency(Number(form.boxRate) / Math.max(1, Number(form.piecesPerBox)))}
                  </strong>{' '}
                  (Box Rate ÷ {form.piecesPerBox} pcs)
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {!editingId && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Opening Stock (Boxes &amp; Packets)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <input
                          type="number"
                          min="0"
                          value={form.initialBoxes}
                          onChange={(e) =>
                            setForm({ ...form, initialBoxes: e.target.value })
                          }
                          placeholder="Boxes"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <span className="text-[10px] text-slate-400">Boxes (B)</span>
                      </div>
                      <div>
                        <input
                          type="number"
                          min="0"
                          value={form.initialPackets}
                          onChange={(e) =>
                            setForm({ ...form, initialPackets: e.target.value })
                          }
                          placeholder="Packets"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <span className="text-[10px] text-slate-400">Packets (P)</span>
                      </div>
                    </div>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Low Stock Alert Threshold (Pieces)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.lowStockThresholdPieces}
                    onChange={(e) =>
                      setForm({ ...form, lowStockThresholdPieces: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Restock Modal */}
      {stockModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Add Stock — {stockModalItem.name}
              </h2>
              <button
                onClick={() => setStockModalItem(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddStock} className="p-5 space-y-4">
              <p className="text-xs text-slate-500">
                Current Stock:{' '}
                <strong className="text-slate-900">
                  {formatStock(stockModalItem.stockPieces, stockModalItem.piecesPerBox)}
                </strong>
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Boxes (B)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stockBoxes}
                    onChange={(e) => setStockBoxes(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Packets (P)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stockPackets}
                    onChange={(e) => setStockPackets(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Note / Reason
                </label>
                <input
                  type="text"
                  value={stockReason}
                  onChange={(e) => setStockReason(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStockModalItem(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  Add Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
