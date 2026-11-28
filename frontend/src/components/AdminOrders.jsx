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
    const confirm = window.confirm(`Cancel Order #${orderId} and release dark-store inventory?`);
    if (!confirm) return;

    setCancellingId(orderId);
    try {
      await ordersApi.cancelOrder(orderId);
      if (onNotify) {
        onNotify({
          type: 'info',
          message: `Order #${orderId} cancelled by admin and stock released`,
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
    if (!dateStr) return 'N/A';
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

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'ALL') return true;
    return o.orderStatus === statusFilter;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PLACED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Placed
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <Ban className="w-3 h-3" />
            Cancelled
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3" />
            Failed
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#e8e8e8] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">GroKart Customer Orders</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Fulfillment records and instant dark-store reservations platform-wide.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            {['ALL', 'PLACED', 'CANCELLED', 'FAILED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === st
                    ? 'bg-[#0c831f] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            onClick={loadOrders}
            title="Refresh"
            className="p-2 border border-[#e8e8e8] rounded-xl hover:bg-slate-50 text-slate-600 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-[#e8e8e8] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Order ID</th>
                <th className="py-3.5 px-4">Customer ID</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Total Amount</th>
                <th className="py-3.5 px-4">Placed Date</th>
                <th className="py-3.5 px-4 text-center">Items</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No orders found matching the filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.orderId;
                  const isPlaced = order.orderStatus === 'PLACED';

                  return (
                    <React.Fragment key={order.orderId}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          #{order.orderId}
                        </td>
                        <td className="py-3.5 px-4 text-slate-800 font-medium">
                          User #{order.userId}
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(order.orderStatus)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                          ${Number(order.totalAmount || 0).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{formatDate(order.createdAt)}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                            {order.items?.length || 0} line {order.items?.length === 1 ? 'item' : 'items'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setExpandedOrderId(isExpanded ? null : order.orderId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {isExpanded ? 'Hide' : 'Items'}
                            </button>

                            {isPlaced && (
                              <button
                                disabled={cancellingId === order.orderId}
                                onClick={() => handleCancelOrder(order.orderId)}
                                className="px-2.5 py-1 text-xs font-semibold rounded-md text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
                              >
                                {cancellingId === order.orderId ? '...' : 'Cancel'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Line items expanded dropdown */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={7} className="p-4 bg-slate-50/80 border-y border-slate-200">
                            <div className="max-w-2xl mx-auto space-y-2">
                              <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                Order #{order.orderId} Line Items
                              </h5>
                              <div className="divide-y divide-slate-200 bg-white rounded-lg border border-slate-200 p-3">
                                {order.items && order.items.length > 0 ? (
                                  order.items.map((line, idx) => (
                                    <div key={idx} className="py-2 flex items-center justify-between text-xs">
                                      <div className="flex items-center gap-3">
                                        <span className="font-mono font-semibold text-slate-600">
                                          SKU #{line.productId}
                                        </span>
                                        <span className="text-slate-800 font-medium">
                                          Product #{line.productId}
                                        </span>
                                        <span className="text-slate-400">× {line.quantity} units</span>
                                      </div>
                                      <div className="text-right">
                                        <span className="text-slate-400 mr-2">
                                          ${Number(line.price).toFixed(2)} / unit
                                        </span>
                                        <span className="font-semibold text-slate-900">
                                          ${(Number(line.price) * line.quantity).toFixed(2)}
                                        </span>
                                      </div>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-xs text-slate-400 py-2 text-center">
                                    No line items attached.
                                  </div>
                                )}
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
