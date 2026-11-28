import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, ArrowRight, CheckCircle2, AlertCircle, Loader2, Clock, MapPin, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ordersApi } from '../services/api';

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
          message: `Order #${newOrder.orderId} placed on GroKart!`,
        });
      }
    } catch (err) {
      setOrderError(err.message || 'Checkout failed. Please verify stock.');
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
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={handleCloseAndReset}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#f4f6fb] shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="bg-white px-5 py-4 border-b border-[#e8e8e8] flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">My Cart</h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#0c831f] font-bold mt-0.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Delivery in 10 minutes</span>
              </div>
            </div>

            <button
              onClick={handleCloseAndReset}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            
            {/* If Order Placed Success */}
            {placedOrder ? (
              <div className="bg-white rounded-2xl border border-[#e8e8e8] p-6 text-center space-y-4 my-4">
                <div className="w-14 h-14 bg-emerald-100 text-[#0c831f] rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Order Confirmed!</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    GroKart Order <span className="font-bold text-slate-900">#{placedOrder.orderId}</span> is now being packed at Dark Store Hub #04.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Fulfillment Status:</span>
                    <span className="font-bold text-[#0c831f]">{placedOrder.orderStatus}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Total Amount:</span>
                    <span className="font-extrabold text-slate-900">
                      ${Number(placedOrder.totalAmount || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Items Count:</span>
                    <span className="font-semibold text-slate-900">
                      {placedOrder.items?.length || 0} line items
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={() => {
                      handleCloseAndReset();
                      if (onViewOrders) onViewOrders();
                    }}
                    className="w-full py-3 px-4 bg-[#0c831f] hover:bg-[#076116] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-xs"
                  >
                    View in My Orders
                  </button>
                  <button
                    onClick={handleCloseAndReset}
                    className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e8e8e8] p-10 text-center space-y-3 my-6">
                <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">Your cart is empty</h3>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Add items from the store to get them delivered in 10 minutes!
                </p>
              </div>
            ) : (
              <>
                {/* Error Banner */}
                {orderError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Checkout error:</span> {orderError}
                    </div>
                  </div>
                )}

                {/* Shipment card (Blinkit style) */}
                <div className="bg-white rounded-2xl border border-[#e8e8e8] p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Clock className="w-3.5 h-3.5 text-[#0c831f]" />
                      <span>Delivery in 10 mins</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Dark Store #04
                    </span>
                  </div>

                  {/* Line Items */}
                  <div className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <div key={item.productId} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 truncate">
                            {item.name}
                          </h4>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            SKU #{item.productId} · ${item.price.toFixed(2)}
                          </div>
                        </div>

                        {/* Blinkit green stepper */}
                        <div className="flex items-center gap-3">
                          <div className="bg-[#0c831f] text-white flex items-center font-black text-xs rounded-lg shadow-2xs overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="px-2 py-1 hover:bg-[#076116] transition-colors"
                            >
                              -
                            </button>
                            <span className="px-1.5 py-1 text-xs font-black min-w-[18px] text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= (item.availableStock || 999)}
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              className="px-2 py-1 hover:bg-[#076116] transition-colors disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>

                          <span className="text-xs font-black text-slate-900 min-w-[50px] text-right">
                            ${(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 text-right">
                    <button
                      onClick={clearCart}
                      className="text-[11px] text-slate-400 hover:text-rose-600 underline font-medium"
                    >
                      Clear all items
                    </button>
                  </div>
                </div>

                {/* Blinkit Bill Details Card */}
                <div className="bg-white rounded-2xl border border-[#e8e8e8] p-4 space-y-2 text-xs">
                  <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
                    Bill Details
                  </div>
                  
                  <div className="flex justify-between text-slate-600">
                    <span>Items Total</span>
                    <span className="font-semibold text-slate-900">${totalAmount.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Charge (10 mins)</span>
                    <span className="font-bold text-[#0c831f]">FREE</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>Dark-Store Packing Fee</span>
                    <span className="font-bold text-[#0c831f]">FREE</span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex justify-between text-sm font-black text-slate-900">
                    <span>Grand Total</span>
                    <span className="text-[#0c831f] text-base">${totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Dark-store reassurance */}
                <div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl text-[11px] text-emerald-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0c831f] flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Instant Reservation:</span> Dark-store inventory is locked in real-time as soon as you place your order.
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer Checkout Button */}
          {!placedOrder && items.length > 0 && (
            <div className="p-4 bg-white border-t border-[#e8e8e8]">
              <button
                disabled={placing}
                onClick={handleCheckout}
                className="w-full py-3.5 px-4 bg-[#0c831f] hover:bg-[#076116] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-between shadow-xs disabled:opacity-60 active:scale-99"
              >
                {placing ? (
                  <div className="flex items-center justify-center gap-2 w-full">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Reserving Stock & Placing Order...</span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] text-emerald-200">Total Bill</span>
                      <span className="text-sm font-extrabold text-white">${totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-black tracking-wider">
                      <span>Place Order</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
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
