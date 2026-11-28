import React, { useState, useEffect } from 'react';
import { Package, RefreshCw, AlertCircle, Clock, CheckCircle2, XCircle, Ban, ArrowLeft, ShoppingBag } from 'lucide-react';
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
      `Cancel Order #${orderId}? Reserved items will be released back to warehouse stock immediately.`
    );
    if (!confirmCancel) return;

    setCancellingId(orderId);
    try {
      await ordersApi.cancelOrder(orderId);
      if (onNotify) {
        onNotify({
          type: 'info',
          message: `Order #${orderId} cancelled. Warehouse inventory has been replenished.`,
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
    if (!dateStr) return 'Recent';
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6 pb-20 max-w-4xl mx-auto">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBrowseCatalog}
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-colors cursor-pointer"
            title="Back to Catalog"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              My Orders & Purchase History
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Track status, review order receipts, and manage recent purchases.
            </p>
          </div>
        </div>

        <button
          onClick={loadOrders}
          title="Refresh"
          className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-medium text-rose-800 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Orders List */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent" />
          <p className="text-xs font-bold text-slate-400">Loading your orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">No orders yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Your cart is waiting! Explore our premium catalog and place your first order.
            </p>
          </div>
          <button
            onClick={onBrowseCatalog}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/25 transition-all cursor-pointer"
          >
            <span>Start Shopping</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const isConfirmed = o.status === 'CONFIRMED' || o.status === 'PENDING';
            const isCancelled = o.status === 'CANCELLED';

            return (
              <div
                key={o.orderId}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 font-bold">
                      <Package className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900 text-sm">Order #{o.orderId}</span>
                        {isConfirmed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase tracking-wide">
                            <CheckCircle2 className="w-3 h-3" />
                            Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200 uppercase tracking-wide">
                            <XCircle className="w-3 h-3" />
                            Cancelled
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        Placed on: {formatDate(o.createdAt || o.orderDate)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right sm:text-right flex items-center sm:flex-col justify-between">
                    <div className="text-base font-black text-slate-900 font-mono">
                      ${Number(o.totalPrice || 0).toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                      Verified Payment
                    </div>
                  </div>
                </div>

                {/* Items breakdown */}
                {o.items && o.items.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Ordered Products
                    </div>
                    <div className="bg-slate-50/80 rounded-2xl p-3 divide-y divide-slate-100 text-xs">
                      {o.items.map((line, idx) => (
                        <div key={idx} className="py-2 flex items-center justify-between first:pt-1 last:pb-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-indigo-700">Product #{line.productId}</span>
                            <span className="text-slate-400">·</span>
                            <span className="font-bold text-slate-700">Quantity: {line.quantity}</span>
                          </div>
                          <div className="font-mono font-bold text-slate-900">
                            ${Number(line.price || 0).toFixed(2)} each
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer Action */}
                <div className="pt-2 flex items-center justify-between text-xs">
                  <div className="text-slate-500 flex items-center gap-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Real-time dispatch status: Standard Express Delivery</span>
                  </div>

                  {isConfirmed && (
                    <button
                      onClick={() => handleCancelOrder(o.orderId)}
                      disabled={cancellingId === o.orderId}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{cancellingId === o.orderId ? 'Cancelling...' : 'Cancel Order'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
