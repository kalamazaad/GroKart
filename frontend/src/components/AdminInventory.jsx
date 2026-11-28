import React, { useState, useEffect } from 'react';
import { Layers, RefreshCw, AlertCircle, Plus, Edit3, Clock, CheckCircle2, AlertTriangle, Trash2, X, ArrowUpRight, Zap } from 'lucide-react';
import { inventoryApi, productsApi } from '../services/api';

export default function AdminInventory({ onNotify }) {
  const [inventoryList, setInventoryList] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsMap, setProductsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Restock / Adjust Modal state
  const [adjustingItem, setAdjustingItem] = useState(null);
  const [newQuantity, setNewQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [quickLoadingId, setQuickLoadingId] = useState(null);

  // Initialize Modal state
  const [showInitModal, setShowInitModal] = useState(false);
  const [initProductId, setInitProductId] = useState('');
  const [initQty, setInitQty] = useState('50');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [invData, prodData] = await Promise.all([
        inventoryApi.getAll().catch(() => []),
        productsApi.getAll().catch(() => []),
      ]);

      const pMap = {};
      if (Array.isArray(prodData)) {
        setProducts(prodData);
        prodData.forEach((p) => {
          pMap[p.productId] = p;
        });
        if (prodData.length > 0 && !initProductId) {
          setInitProductId(String(prodData[0].productId));
        }
      }
      setProductsMap(pMap);

      if (Array.isArray(invData)) {
        const sorted = [...invData].sort((a, b) => a.productId - b.productId);
        setInventoryList(sorted);
      } else {
        setInventoryList([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdjust = (item) => {
    setAdjustingItem(item);
    setNewQuantity(String(item.availableQuantity));
  };

  const handleSaveAdjust = async (e) => {
    e.preventDefault();
    if (!adjustingItem) return;
    setSubmitting(true);
    try {
      await inventoryApi.update(adjustingItem.productId, {
        availableQuantity: parseInt(newQuantity, 10),
      });
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Stock for SKU #${adjustingItem.productId} updated to ${newQuantity} units (Auto-refill notification triggered if threshold crossed)`,
        });
      }
      setAdjustingItem(null);
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to update stock' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Quick Restock helper (+10 or +50)
  const handleQuickRestock = async (item, delta) => {
    setQuickLoadingId(item.productId);
    const updatedQty = Math.max(0, Number(item.availableQuantity) + delta);
    try {
      await inventoryApi.update(item.productId, {
        availableQuantity: updatedQty,
      });
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Quick Restocked! SKU #${item.productId} +${delta} units (Now: ${updatedQty})`,
        });
      }
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Quick restock failed' });
      }
    } finally {
      setQuickLoadingId(null);
    }
  };

  const handleDelete = async (productId) => {
    if (!window.confirm(`Delete warehouse inventory record for SKU #${productId}?`)) return;
    try {
      await inventoryApi.delete(productId);
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Inventory record for SKU #${productId} deleted`,
        });
      }
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to delete record' });
      }
    }
  };

  const handleInitSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await inventoryApi.create({
        productId: parseInt(initProductId, 10),
        availableQuantity: parseInt(initQty, 10),
      });
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Warehouse inventory initialized for SKU #${initProductId}`,
        });
      }
      setShowInitModal(false);
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to initialize inventory' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const outOfStockCount = inventoryList.filter((i) => i.availableQuantity <= 0).length;
  const lowStockCount = inventoryList.filter((i) => i.availableQuantity > 0 && i.availableQuantity <= 5).length;

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Warehouse & Inventory Stock
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time dark-store available balances, stock reservations, and automated threshold alerts.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end md:self-auto">
          <button
            onClick={() => setShowInitModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Initialize SKU Stock</span>
          </button>

          <button
            onClick={loadData}
            title="Refresh"
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-medium text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Tracked SKUs</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{inventoryList.length}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Low Stock SKUs (≤ 5)</div>
            <div className="text-2xl font-black text-amber-600 mt-0.5">{lowStockCount}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600">Out of Stock (0)</div>
            <div className="text-2xl font-black text-rose-600 mt-0.5">{outOfStockCount}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">SKU ID</th>
                <th className="py-3.5 px-5">Product Details</th>
                <th className="py-3.5 px-5">Available Stock</th>
                <th className="py-3.5 px-5">Stock Meter</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Last Updated</th>
                <th className="py-3.5 px-5 text-right">Quick Restock / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventoryList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400 font-medium">
                    {loading ? 'Fetching warehouse inventory...' : 'No inventory records found.'}
                  </td>
                </tr>
              ) : (
                inventoryList.map((item) => {
                  const prod = productsMap[item.productId];
                  const qty = Number(item.availableQuantity);
                  const isZero = qty <= 0;
                  const isLow = qty > 0 && qty <= 5;
                  const percent = Math.min(100, Math.round((qty / 50) * 100));

                  return (
                    <tr key={item.productId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5 font-mono font-bold text-slate-700">
                        #{item.productId}
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-extrabold text-slate-900">
                          {prod ? prod.name : `Product #${item.productId}`}
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          {prod?.category || 'General'} · Price: ${prod ? Number(prod.price).toFixed(2) : '0.00'}
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className={`font-mono text-sm font-black ${
                          isZero ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-slate-900'
                        }`}>
                          {qty} units
                        </span>
                      </td>
                      <td className="py-4 px-5 min-w-[120px]">
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isZero ? 'bg-rose-500 w-1' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {percent}% of target capacity (50)
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        {isZero ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200 uppercase tracking-wide">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-700 border border-amber-200 uppercase tracking-wide">
                            Low Stock (≤ 5)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase tracking-wide">
                            Optimal
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 font-mono text-[11px] text-slate-500">
                        {item.lastUpdated ? new Date(item.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick +10 button */}
                          <button
                            onClick={() => handleQuickRestock(item, 10)}
                            disabled={quickLoadingId === item.productId}
                            title="Add 10 units"
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-bold border border-indigo-200 transition-colors cursor-pointer"
                          >
                            +10
                          </button>

                          {/* Quick +50 button */}
                          <button
                            onClick={() => handleQuickRestock(item, 50)}
                            disabled={quickLoadingId === item.productId}
                            title="Add 50 units"
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-bold border border-indigo-200 transition-colors cursor-pointer"
                          >
                            +50
                          </button>

                          {/* Custom adjust */}
                          <button
                            onClick={() => handleOpenAdjust(item)}
                            title="Custom Adjust"
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(item.productId)}
                            title="Delete SKU Record"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {adjustingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-base">
                Adjust SKU #{adjustingItem.productId} Stock
              </h3>
              <button onClick={() => setAdjustingItem(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdjust} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Available Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustingItem(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {submitting ? 'Updating...' : 'Save Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Initialize Modal */}
      {showInitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-base">
                Initialize Product Stock
              </h3>
              <button onClick={() => setShowInitModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInitSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Product
                </label>
                <select
                  value={initProductId}
                  onChange={(e) => setInitProductId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 font-medium"
                >
                  {products.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      #{p.productId} - {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Starting Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  max="5000"
                  value={initQty}
                  onChange={(e) => setInitQty(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInitModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {submitting ? 'Initializing...' : 'Initialize'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
