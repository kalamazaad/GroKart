import React, { useState, useEffect } from 'react';
import { Layers, RefreshCw, AlertCircle, Plus, Edit3, Clock, CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';
import { inventoryApi, productsApi } from '../services/api';

export default function AdminInventory({ onNotify }) {
  const [inventoryList, setInventoryList] = useState([]);
  const [productsMap, setProductsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Restock / Adjust Modal state
  const [adjustingItem, setAdjustingItem] = useState(null);
  const [newQuantity, setNewQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
        prodData.forEach((p) => {
          pMap[p.productId] = p;
        });
      }
      setProductsMap(pMap);

      if (Array.isArray(invData)) {
        // Sort by productId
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
          message: `Stock for SKU #${adjustingItem.productId} updated to ${newQuantity} units`,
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
          message: `Inventory initialized for SKU #${initProductId}`,
        });
      }
      setShowInitModal(false);
      setInitProductId('');
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to initialize inventory' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Just now';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#e8e8e8] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">GroKart Dark-Store Stock</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live on-shelf stock levels for automated 10-minute order fulfillment.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            title="Refresh"
            className="p-2 border border-[#e8e8e8] rounded-xl hover:bg-slate-50 text-slate-600 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setShowInitModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0c831f] hover:bg-[#076116] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Initialize Record
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-[#e8e8e8] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">SKU / ID</th>
                <th className="py-3.5 px-4">Product Name</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-center">Available Quantity</th>
                <th className="py-3.5 px-4 text-center">Stock Health</th>
                <th className="py-3.5 px-4">Last Updated</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && inventoryList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
                    Loading dark-store inventory...
                  </td>
                </tr>
              ) : inventoryList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No dark-store inventory records found. Initialize records for existing products.
                  </td>
                </tr>
              ) : (
                inventoryList.map((item) => {
                  const product = productsMap[item.productId];
                  const qty = item.availableQuantity;
                  const isDepleted = qty <= 0;
                  const isLow = qty > 0 && qty <= 10;

                  return (
                    <tr key={item.productId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                        #{item.productId}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {product ? product.name : `Product #${item.productId}`}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {product?.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-slate-900 text-base">{qty}</span>
                        <span className="text-xs text-slate-400 ml-1">units</span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isDepleted ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3.5 h-3.5" />
                            Depleted
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Low Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Adequate
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDate(item.lastUpdated)}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenAdjust(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Adjust Stock
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustingItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Adjust Dark-Store Stock
              </h3>
              <button onClick={() => setAdjustingItem(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Update on-hand count for SKU #{adjustingItem.productId}{' '}
              {productsMap[adjustingItem.productId] ? `(${productsMap[adjustingItem.productId].name})` : ''}.
            </p>

            <form onSubmit={handleSaveAdjust} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Available Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustingItem(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#0c831f] hover:bg-[#076116] rounded-xl shadow-xs disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-[#e8e8e8]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Initialize Dark-Store Record
              </h3>
              <button onClick={() => setShowInitModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInitSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product ID (SKU)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="e.g. 1"
                  value={initProductId}
                  onChange={(e) => setInitProductId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0c831f] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Available Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={initQty}
                  onChange={(e) => setInitQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0c831f] focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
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
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#0c831f] hover:bg-[#076116] rounded-xl shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Initialize'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
