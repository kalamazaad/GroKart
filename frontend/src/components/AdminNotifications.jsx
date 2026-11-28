import React, { useState, useEffect } from 'react';
import { Bell, RefreshCw, AlertTriangle, CheckCircle2, Trash2, Clock, Check, ShieldAlert, Plus, Zap, ArrowRight, X } from 'lucide-react';
import { notificationsApi, productsApi } from '../services/api';

export default function AdminNotifications({ onNotify }) {
  const [notifications, setNotifications] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsMap, setProductsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  // Trigger alert simulation modal
  const [showSimModal, setShowSimModal] = useState(false);
  const [simProductId, setSimProductId] = useState('');
  const [simQty, setSimQty] = useState('3');
  const [simThreshold, setSimThreshold] = useState('10');
  const [simSubmitting, setSimSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [notifData, prodData] = await Promise.all([
        notificationsApi.getAll().catch(() => []),
        productsApi.getAll().catch(() => []),
      ]);

      const pMap = {};
      if (Array.isArray(prodData)) {
        setProducts(prodData);
        prodData.forEach((p) => {
          pMap[p.productId] = p;
        });
        if (prodData.length > 0 && !simProductId) {
          setSimProductId(String(prodData[0].productId));
        }
      }
      setProductsMap(pMap);

      if (Array.isArray(notifData)) {
        setNotifications([...notifData].reverse());
      } else {
        setNotifications([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleAcknowledge = async (id) => {
    setActionLoading(id);
    try {
      await notificationsApi.acknowledge(id);
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Purchase Order initiated for Refill Alert #${id}. Status updated to ACKNOWLEDGED.`,
        });
      }
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to acknowledge alert' });
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete notification record #${id}?`)) return;
    setActionLoading(id);
    try {
      await notificationsApi.delete(id);
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Alert record #${id} deleted from notification service`,
        });
      }
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to delete alert' });
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleSimulateAlert = async (e) => {
    e.preventDefault();
    setSimSubmitting(true);
    try {
      const selectedProd = productsMap[simProductId];
      const prodName = selectedProd ? selectedProd.name : `Product #${simProductId}`;
      await notificationsApi.triggerLowStock(
        parseInt(simProductId, 10),
        parseInt(simQty, 10),
        parseInt(simThreshold, 10),
        prodName
      );
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `⚡ Live alert simulated! StockRefillNotificationService recorded low-stock for ${prodName}.`,
        });
      }
      setShowSimModal(false);
      await loadData();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to simulate alert' });
      }
    } finally {
      setSimSubmitting(false);
    }
  };

  const pendingCount = notifications.filter(
    (n) => n.status === 'TRIGGERED' || n.status === 'PENDING_ACTION' || n.status === 'PENDING'
  ).length;

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Stock Refill & Warehouse Notifications
                </h1>
                {pendingCount > 0 && (
                  <span className="px-2.5 py-0.5 text-xs font-black bg-rose-500 text-white rounded-full shadow-sm animate-pulse">
                    {pendingCount} Action Required
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Automated replenishment dispatcher monitoring inventory thresholds across microservices.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end md:self-auto">
          <button
            onClick={() => setShowSimModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Simulate Low Stock</span>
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
          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Notifications</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{notifications.length}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
            <Bell className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600">Pending Refill PO</div>
            <div className="text-2xl font-black text-rose-600 mt-0.5">{pendingCount}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Resolved / Restocked</div>
            <div className="text-2xl font-black text-emerald-600 mt-0.5">{notifications.length - pendingCount}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Notifications Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">ID</th>
                <th className="py-3.5 px-5">Product & SKU</th>
                <th className="py-3.5 px-5">Alert Type</th>
                <th className="py-3.5 px-5">Remaining Stock</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Timestamp</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400 font-medium">
                    {loading ? 'Checking notification service...' : 'No stock alerts recorded. All inventory healthy!'}
                  </td>
                </tr>
              ) : (
                notifications.map((item) => {
                  const alertId = item.notificationId || item.id;
                  const prod = productsMap[item.productId];
                  const isPending = item.status === 'TRIGGERED' || item.status === 'PENDING_ACTION' || item.status === 'PENDING';
                  const isAck = item.status === 'ACKNOWLEDGED';
                  const isRestocked = item.status === 'RESOLVED' || item.status === 'RESTOCKED';

                  return (
                    <tr key={alertId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5 font-mono font-bold text-slate-700">
                        #{alertId}
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-extrabold text-slate-900">
                          {prod ? prod.name : item.productName || `Product #${item.productId}`}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          SKU ID: {item.productId}
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-700">
                          {item.alertType || 'LOW_STOCK_ALERT'}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <span className={`inline-flex items-center gap-1 font-mono font-black ${
                          item.currentQuantity === 0
                            ? 'text-rose-600'
                            : item.currentQuantity <= (item.thresholdQuantity || 10)
                            ? 'text-amber-600'
                            : 'text-slate-800'
                        }`}>
                          {item.currentQuantity} units
                        </span>
                        <span className="text-[11px] text-slate-400 ml-1">
                          (threshold: {item.thresholdQuantity || 10})
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        {isPending && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200 uppercase tracking-wide">
                            <AlertTriangle className="w-3 h-3" />
                            Refill Required
                          </span>
                        )}
                        {isAck && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-100 text-blue-700 border border-blue-200 uppercase tracking-wide">
                            <Clock className="w-3 h-3" />
                            PO Dispatched
                          </span>
                        )}
                        {isRestocked && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase tracking-wide">
                            <Check className="w-3 h-3" />
                            Replenished
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 font-mono text-[11px] text-slate-500">
                        {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Just now'}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {isPending && (
                            <button
                              onClick={() => handleAcknowledge(alertId)}
                              disabled={actionLoading === alertId}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                            >
                              {actionLoading === alertId ? 'Saving...' : 'Acknowledge PO'}
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(alertId)}
                            disabled={actionLoading === alertId}
                            title="Delete Record"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Modal: Simulate Low Stock Trigger for Demo */}
      {showSimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-indigo-600" />
                <h3 className="font-extrabold text-slate-900 text-base">
                  Simulate Stock Refill Trigger
                </h3>
              </div>
              <button
                onClick={() => setShowSimModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Demonstrates inter-service notification dispatch from Inventory Service to StockRefillNotificationService.
            </p>

            <form onSubmit={handleSimulateAlert} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Product
                </label>
                <select
                  value={simProductId}
                  onChange={(e) => setSimProductId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 font-medium"
                >
                  {products.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      #{p.productId} - {p.name} (${Number(p.price).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Simulated Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={simQty}
                    onChange={(e) => setSimQty(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alert Threshold
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={simThreshold}
                    onChange={(e) => setSimThreshold(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSimModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={simSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {simSubmitting ? 'Dispatching...' : 'Dispatch Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
