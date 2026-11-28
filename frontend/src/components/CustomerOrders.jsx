import React, { useState, useEffect } from 'react';
import { Package, RefreshCw, AlertCircle, Clock, CheckCircle2, XCircle, Ban, ArrowLeft } from 'lucide-react';
import { ordersApi } from '../services/api';

export default function CustomerOrders({ onBrowseCatalog, onNotify }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ordersApi.getMyOrders();
      if (Array.isArray(data)) {
        const sorted = [...data].sort((a, b) => b.orderId - a.orderId);
        setOrders(sorted);
      } else {
        setOrders([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    const confirmCancel = window.confirm(
      `Cancel GroKart Order #${orderId}? Reserved items will be released back to dark-store inventory immediately.`
    );
    if (!confirmCancel) return;

    setCancellingId(orderId);
    try {
      await ordersApi.cancelOrder(orderId);
      if (onNotify) {
        onNotify({
          type: 'info',
          message: `Order #${orderId} cancelled. Dark-store inventory released.`,
        });
      }
      await loadOrders();
    } catch (err) {
      if (onNotify) {
        onNotify({
          type: 'error',
          message: err.message || 'Failed to cancel order',
        });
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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PLACED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 text-[#0c831f] border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Placed (Dark Store Packing)
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
            <Ban className="w-3 h-3" />
            Cancelled
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3" />
            Failed
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-[#e8e8e8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-black text-slate-900 tracking-tight">My GroKart Orders</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time status of 10-minute automated fulfillment from Dark Store Hub #04.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadOrders}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-[#e8e8e8] rounded-xl hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && orders.length === 0 && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#e8e8e8] p-5 animate-pulse space-y-4">
              <div className="flex justify-between">
                <div className="h-4 bg-slate-100 rounded w-1/4"></div>
                <div className="h-4 bg-slate-100 rounded w-20"></div>
              </div>
              <div className="h-10 bg-slate-50 rounded-xl"></div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && orders.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#e8e8e8] p-12 text-center max-w-sm mx-auto my-6">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">No orders placed yet</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Your GroKart order history will appear here once you check out.
          </p>
          {onBrowseCatalog && (
            <button
              onClick={onBrowseCatalog}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0c831f] hover:bg-[#076116] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-xs"
            >
              Start Shopping
            </button>
          )}
        </div>
      )}

      {/* Orders List */}
      <div className="space-y-4">
        {orders.map((order) => {
          const isPlaced = order.orderStatus === 'PLACED';
          const isCancelling = cancellingId === order.orderId;

          return (
            <div
              key={order.orderId}
              className="bg-white rounded-2xl border border-[#e8e8e8] overflow-hidden shadow-xs hover:border-slate-300 transition-all"
            >
              {/* Order Card Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#f8cb46]/30 text-slate-900 flex items-center justify-center font-black text-xs border border-[#f8cb46]/50">
                    #{order.orderId}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-900 text-sm">
                        Order #{order.orderId}
                      </span>
                      {getStatusBadge(order.orderStatus)}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                      <Clock className="w-3 h-3 text-[#0c831f]" />
                      <span>{formatDate(order.createdAt)} · Express Fulfillment</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-auto">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                    <span className="text-sm font-black text-[#0c831f]">
                      ${Number(order.totalAmount || 0).toFixed(2)}
                    </span>
                  </div>

                  {isPlaced && (
                    <button
                      disabled={isCancelling}
                      onClick={() => handleCancelOrder(order.orderId)}
                      className="px-3 py-1.5 text-xs font-bold rounded-xl text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
                    >
                      {isCancelling ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div className="p-4 sm:p-5">
                <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
                  Items Fulfilled ({order.items?.length || 0})
                </div>

                <div className="divide-y divide-slate-100">
                  {order.items && order.items.length > 0 ? (
                    order.items.map((item, idx) => (
                      <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                            SKU #{item.productId}
                          </span>
                          <span className="text-slate-800 font-medium">Product #{item.productId}</span>
                          <span className="text-slate-400 font-bold">× {item.quantity}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-400 mr-2 font-medium">
                            ${Number(item.price).toFixed(2)} ea
                          </span>
                          <span className="font-bold text-slate-900">
                            ${(Number(item.price) * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-400 italic py-2">
                      No items recorded.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
