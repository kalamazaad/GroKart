import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, ArrowRight, CheckCircle2, AlertCircle, Loader2, Clock, ShieldCheck, Tag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ordersApi } from '../services/api';
import { getProductImageUrl } from '../utils/productImages';

export default function CartDrawer({ isOpen, onClose, onViewOrders, onNotify }) {
  const { items, updateQuantity, removeFromCart, clearCart, totalAmount, totalCount } = useCart();
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [orderError, setOrderError] = useState(null);

  if (!isOpen) return null;

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setPlacing(true);
    setOrderError(null);
    setPlacedOrder(null);

    const payloadItems = items.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
    }));

    try {
      const response = await ordersApi.placeOrder(payloadItems);
      const newOrder = response.order;
      setPlacedOrder(newOrder);
      clearCart();
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Order #${newOrder.orderId} placed successfully! Warehouse stock reserved.`,
        });
      }
    } catch (err) {
      setOrderError(err.message || 'Checkout failed. Please check stock levels.');
    } finally {
      setPlacing(false);
    }
  };

  const handleCloseAndReset = () => {
    setPlacedOrder(null);
    setOrderError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={handleCloseAndReset}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-slate-900 text-sm">Shopping Cart</h2>
                <p className="text-[11px] text-slate-500 font-medium">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'} in your bag
                </p>
              </div>
            </div>

            <button
              onClick={handleCloseAndReset}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Success state after order placed */}
            {placedOrder ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-sm animate-bounce">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-lg">Order Placed!</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Order <span className="font-mono font-bold text-slate-900">#{placedOrder.orderId}</span> has been confirmed.
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-left space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Order Total:</span>
                    <span className="font-mono font-bold text-slate-900">${Number(placedOrder.totalPrice || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Status:</span>
                    <span className="font-bold text-emerald-600 uppercase text-[10px] tracking-wide">CONFIRMED</span>
                  </div>
                </div>

                <div className="pt-4 flex flex-col gap-2">
                  <button
                    onClick={() => {
                      handleCloseAndReset();
                      onViewOrders();
                    }}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    View My Orders
                  </button>
                  <button
                    onClick={handleCloseAndReset}
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-slate-100 flex items-center justify-center text-2xl text-slate-400">
                  🛒
                </div>
                <h3 className="font-bold text-slate-800 text-sm">Your cart is empty</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Browse products in our store and add them to your cart.
                </p>
              </div>
            ) : (
              <>
                {orderError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span>{orderError}</span>
                  </div>
                )}

                {/* Items List */}
                <div className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const img = getProductImageUrl(item.name, item.category);
                    return (
                      <div key={item.productId} className="py-3.5 flex items-center gap-3">
                        <img
                          src={img}
                          alt=""
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-extrabold text-slate-900 text-xs line-clamp-1">{item.name}</h4>
                          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                            ${Number(item.price).toFixed(2)} each
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center gap-2 bg-slate-100 rounded-lg px-2 py-0.5 border border-slate-200">
                              <button
                                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                                className="w-5 h-5 flex items-center justify-center font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="font-mono font-bold text-xs min-w-[12px] text-center text-slate-900">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                                className="w-5 h-5 flex items-center justify-center font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            <button
                              onClick={() => removeFromCart(item.productId)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Guarantee Pill */}
                <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-center gap-2.5 text-xs text-indigo-900 font-medium">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                  <span>Real-time warehouse reservation & verified delivery dispatch</span>
                </div>
              </>
            )}
          </div>

          {/* Footer Checkout Summary */}
          {!placedOrder && items.length > 0 && (
            <div className="p-5 border-t border-slate-100 bg-slate-50/70 space-y-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal ({totalCount} items):</span>
                  <span className="font-mono font-bold text-slate-800">${totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping:</span>
                  <span className="font-bold text-emerald-600">FREE</span>
                </div>
                <div className="flex justify-between text-slate-900 font-black text-sm pt-2 border-t border-slate-200">
                  <span>Total Amount:</span>
                  <span className="font-mono text-base text-indigo-700">${totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                disabled={placing}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {placing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm & Pay ${totalAmount.toFixed(2)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
