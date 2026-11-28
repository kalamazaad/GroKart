import React, { useState, useEffect } from 'react';
import { Bell, RefreshCw, AlertTriangle, CheckCircle2, Trash2, Clock, Check, ShieldAlert } from 'lucide-react';
import { notificationsApi, productsApi } from '../services/api';

export default function AdminNotifications({ onNotify }) {
  const [notifications, setNotifications] = useState([]);
  const [productsMap, setProductsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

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
        prodData.forEach((p) => {
          pMap[p.productId] = p;
        });
      }
      setProductsMap(pMap);

      if (Array.isArray(notifData)) {
        // Sort newest first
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
          message: `Refill Order initiated for Notification #${id}`,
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
    if (!window.confirm(`Delete notification alert #${id}?`)) return;
    setActionLoading(id);
    try {
      await notificationsApi.delete(id);
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Alert #${id} deleted`,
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

  const pendingCount = notifications.filter(
    (n) => n.status === 'PENDING_ACTION' || n.status === 'PENDING'
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#e8e8e8] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Stock Refill & Inventory Alerts
            </h1>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-black bg-rose-500 text-white rounded-full animate-pulse">
                {pendingCount} Pending
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time replenishment alerts triggered when dark-store stock drops below threshold (5 units).
          </p>
        </div>

        <button
          onClick={loadData}
          title="Refresh"
          className="p-2 border border-[#e8e8e8] rounded-xl hover:bg-slate-50 text-slate-600 transition-colors self-end md:self-auto shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#e8e8e8] shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Alerts</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{notifications.length}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
            <Bell className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#e8e8e8] shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600">Action Required</div>
            <div className="text-2xl font-black text-rose-600 mt-0.5">{pendingCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#e8e8e8] shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Replenished / Acknowledged</div>
            <div className="text-2xl font-black text-emerald-600 mt-0.5">{notifications.length - pendingCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Notifications Table */}
      <div className="bg-white rounded-2xl border border-[#e8e8e8] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-[#e8e8e8] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Alert ID</th>
                <th className="py-3 px-4">Product Details</th>
                <th className="py-3 px-4">Dark Store Level</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f0]">
              {notifications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                    {loading ? 'Loading alerts...' : 'No stock alerts recorded. All inventory healthy!'}
                  </td>
                </tr>
              ) : (
                notifications.map((item) => {
                  const prod = productsMap[item.productId];
                  const isPending = item.status === 'PENDING_ACTION' || item.status === 'PENDING';
                  const isAck = item.status === 'ACKNOWLEDGED';
                  const isRestocked = item.status === 'RESTOCKED';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">
                        #{item.id}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {prod ? prod.name : item.productName || `Product #${item.productId}`}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          SKU ID: {item.productId}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 font-mono font-black ${
                          item.currentQuantity === 0
                            ? 'text-rose-600'
                            : item.currentQuantity <= (item.threshold || 5)
                            ? 'text-amber-600'
                            : 'text-slate-800'
                        }`}>
                          {item.currentQuantity} units
                        </span>
                        <span className="text-[11px] text-slate-400 ml-1">
                          (threshold: {item.threshold || 5})
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {isPending && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200 uppercase tracking-wide">
                            <AlertTriangle className="w-3 h-3" />
                            Pending Refill
                          </span>
                        )}
                        {isAck && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-700 border border-blue-200 uppercase tracking-wide">
                            <Clock className="w-3 h-3" />
                            PO Dispatched
                          </span>
                        )}
                        {isRestocked && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase tracking-wide">
                            <Check className="w-3 h-3" />
                            Replenished
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Just now'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isPending && (
                            <button
                              onClick={() => handleAcknowledge(item.id)}
                              disabled={actionLoading === item.id}
                              className="px-2.5 py-1 bg-[#0c831f] hover:bg-[#0a6c19] text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                            >
                              {actionLoading === item.id ? 'Saving...' : 'Acknowledge Refill'}
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(item.id)}
                            disabled={actionLoading === item.id}
                            title="Delete Record"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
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
    </div>
  );
}
