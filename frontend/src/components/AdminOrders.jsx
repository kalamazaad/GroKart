import React, { useState, useEffect } from 'react';
import { ShoppingBag, RefreshCw, AlertCircle, Clock, CheckCircle2, XCircle, Ban, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import { ordersApi } from '../services/api';

export default function AdminOrders({ onNotify }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [cancellingId, setCancellingId] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ordersApi.getAllOrders();
      if (Array.isArray(data)) {
        const sorted = [...data].sort((a, b) => b.orderId - a.orderId);
        setOrders(sorted);
      } else {
        setOrders([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load platform orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    const confirm = window.confirm(`Cancel Order #${orderId} and release warehouse stock?`);
    if (!confirm) return;

    setCancellingId(orderId);
    try {
      await ordersApi.cancelOrder(orderId);
      if (onNotify) {
        onNotify({
          type: 'info',
          message: `Order #${orderId} cancelled and stock released back to inventory`,
        });
      }
      await loadOrders();
    } catch (err) {
      if (onNotify) {
        onNotify({ type: 'error', message: err.message || 'Failed to cancel order' });
      }
    } finally {
      setCancellingId(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recent';
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'ALL') return true;
    return o.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Order Fulfillment & Processing
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Master dispatch ledger across multi-service order checkout transactions.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto">
          {/* Status Filter */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200">
            {['ALL', 'CONFIRMED', 'CANCELLED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  statusFilter === st ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            onClick={loadOrders}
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

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Order ID</th>
                <th className="py-3.5 px-5">Customer ID</th>
                <th className="py-3.5 px-5">Items Breakdown</th>
                <th className="py-3.5 px-5">Total Value</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Order Date</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400 font-medium">
                    {loading ? 'Fetching orders from Order Service...' : 'No orders found matching criteria.'}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => {
                  const isExpanded = expandedOrderId === o.orderId;
                  const isCancelled = o.status === 'CANCELLED';
                  const isConfirmed = o.status === 'CONFIRMED' || o.status === 'PENDING';
                  const itemsCount = o.items ? o.items.length : 0;

                  return (
                    <React.Fragment key={o.orderId}>
                      <tr className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-5 font-mono font-bold text-slate-900">
                          #{o.orderId}
                        </td>
                        <td className="py-4 px-5 font-mono text-slate-600">
                          User #{o.userId}
                        </td>
                        <td className="py-4 px-5">
                          <button
                            onClick={() => setExpandedOrderId(isExpanded ? null : o.orderId)}
                            className="inline-flex items-center gap-1.5 font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                          >
                            <span>{itemsCount} {itemsCount === 1 ? 'item' : 'items'}</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                        <td className="py-4 px-5 font-mono font-black text-slate-900 text-sm">
                          ${Number(o.totalPrice || 0).toFixed(2)}
                        </td>
                        <td className="py-4 px-5">
                          {isConfirmed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase tracking-wide">
                              <CheckCircle2 className="w-3 h-3" />
                              Confirmed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200 uppercase tracking-wide">
                              <XCircle className="w-3 h-3" />
                              Cancelled
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-5 font-mono text-[11px] text-slate-500">
                          {formatDate(o.createdAt || o.orderDate)}
                        </td>
                        <td className="py-4 px-5 text-right">
                          {isConfirmed && (
                            <button
                              onClick={() => handleCancelOrder(o.orderId)}
                              disabled={cancellingId === o.orderId}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                              <span>{cancellingId === o.orderId ? 'Releasing...' : 'Cancel & Release'}</span>
                            </button>
                          )}
                        </td>
                      </tr>

                      {/* Items details dropdown row */}
                      {isExpanded && o.items && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={7} className="px-5 py-3">
                            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                              <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                                Order Line Items Breakdown
                              </div>
                              <div className="divide-y divide-slate-100">
                                {o.items.map((line, idx) => (
                                  <div key={idx} className="py-2 flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono font-bold text-slate-500">Product #{line.productId}</span>
                                      <span className="text-slate-400">·</span>
                                      <span className="font-bold text-slate-800">Qty: {line.quantity}</span>
                                    </div>
                                    <div className="font-mono font-bold text-slate-900">
                                      ${Number(line.price || 0).toFixed(2)} each
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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
