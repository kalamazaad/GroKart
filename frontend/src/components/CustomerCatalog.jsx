import React, { useState, useEffect, useMemo } from 'react';
import { Search, ShoppingBag, Clock, Sparkles, AlertCircle, RefreshCw, Layers, ArrowRight } from 'lucide-react';
import { productsApi, inventoryApi } from '../services/api';
import { useCart } from '../context/CartContext';

// Blinkit-style category mapping with icons
const CATEGORY_META = {
  Dairy: { icon: '🥛', label: 'Dairy & Breakfast', color: 'bg-blue-50 text-blue-700' },
  Produce: { icon: '🥦', label: 'Vegetables & Fruits', color: 'bg-emerald-50 text-emerald-700' },
  Bakery: { icon: '🍞', label: 'Bakery & Biscuits', color: 'bg-amber-50 text-amber-700' },
  Beverages: { icon: '🧃', label: 'Cold Drinks & Juices', color: 'bg-purple-50 text-purple-700' },
  Pantry: { icon: '🍚', label: 'Atta, Rice & Dal', color: 'bg-orange-50 text-orange-700' },
  Snacks: { icon: '🍿', label: 'Munchies & Chips', color: 'bg-pink-50 text-pink-700' },
  Household: { icon: '🧼', label: 'Cleaning & Essentials', color: 'bg-teal-50 text-teal-700' },
  Default: { icon: '🛒', label: 'Grocery Items', color: 'bg-slate-100 text-slate-700' },
};

export default function CustomerCatalog({ onNotify, searchTerm = '', onOpenCart }) {
  const [products, setProducts] = useState([]);
  const [inventoryMap, setInventoryMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { addToCart, updateQuantity, items: cartItems, totalCount, totalAmount } = useCart();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [productsData, inventoryData] = await Promise.all([
        productsApi.getAll().catch(() => []),
        inventoryApi.getAll().catch(() => []),
      ]);

      const invMap = {};
      if (Array.isArray(inventoryData)) {
        inventoryData.forEach((inv) => {
          invMap[inv.productId] = inv.availableQuantity;
        });
      }
      setInventoryMap(invMap);

      if (Array.isArray(productsData)) {
        setProducts(productsData);
      } else {
        setProducts([]);
      }
      setLoading(false);
    } catch (err) {
      setError(err.message || 'Failed to load catalog');
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Distinct categories
  const categories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['All', ...Array.from(set)];
  }, [products]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !searchTerm ||
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(p.productId).includes(searchTerm);
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [products, searchTerm, selectedCategory]);

  return (
    <div className="space-y-6 pb-20">
      
      {/* Blinkit-Style Dark-Store Announcement Banner */}
      <div className="bg-gradient-to-r from-[#f8cb46]/20 via-[#f8cb46]/10 to-transparent border border-[#f8cb46]/40 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#f8cb46] text-black font-black flex items-center justify-center text-lg flex-shrink-0 shadow-xs">
            ⚡️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight">
                GroKart 10-Minute Dark Store Fulfillment
              </h2>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#0c831f] text-white text-[10px] font-black uppercase tracking-wider">
                Instant Delivery
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Automated inventory reservation from dark-store shelves directly to your doorstep.
            </p>
          </div>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-[#e8e8e8] hover:bg-slate-50 rounded-xl transition-all shadow-2xs self-end sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Stock</span>
        </button>
      </div>

      {/* Main Browse Layout: Category Sidebar (desktop) / Category Strip (mobile) + Products Grid */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        
        {/* Left Category Navigation (Blinkit style vertical sidebar) */}
        <aside className="w-full md:w-56 flex-shrink-0 md:sticky md:top-24 bg-white rounded-2xl border border-[#e8e8e8] p-3 shadow-xs">
          <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 px-3 py-2">
            Categories
          </div>
          <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible pb-1 md:pb-0 scrollbar-none">
            {categories.map((cat) => {
              const meta = CATEGORY_META[cat] || CATEGORY_META.Default;
              const isSelected = selectedCategory === cat;

              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#0c831f] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-sm">{cat === 'All' ? '⚡️' : meta.icon}</span>
                  <span className="truncate">{cat === 'All' ? 'All Groceries' : meta.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Products Area */}
        <div className="flex-1 w-full space-y-4">
          
          {/* Header of Section */}
          <div className="flex items-center justify-between px-1">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <span>{selectedCategory === 'All' ? 'All Fresh Items' : selectedCategory}</span>
              <span className="text-xs font-semibold text-slate-400">
                ({filteredProducts.length} items)
              </span>
            </h3>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>{error}</div>
            </div>
          )}

          {/* Loading Skeletons */}
          {loading && products.length === 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="bg-white rounded-2xl border border-[#e8e8e8] p-3.5 space-y-3 animate-pulse">
                  <div className="h-28 bg-slate-100 rounded-xl"></div>
                  <div className="h-4 bg-slate-100 rounded w-2/3"></div>
                  <div className="h-3 bg-slate-100 rounded w-1/3"></div>
                  <div className="pt-2 flex justify-between items-center">
                    <div className="h-5 bg-slate-100 rounded w-12"></div>
                    <div className="h-7 bg-slate-100 rounded w-16"></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && filteredProducts.length === 0 && (
            <div className="bg-white rounded-2xl border border-[#e8e8e8] p-12 text-center max-w-sm mx-auto">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="text-sm font-bold text-slate-800">No products found</h4>
              <p className="text-xs text-slate-500 mt-1">
                Try searching for something else or pick a different category.
              </p>
            </div>
          )}

          {/* Blinkit Product Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredProducts.map((product) => {
              const hasInventory = inventoryMap[product.productId] !== undefined;
              const availableStock = hasInventory ? inventoryMap[product.productId] : 0;
              const isOutOfStock = availableStock <= 0;
              const isLowStock = hasInventory && availableStock > 0 && availableStock <= 5;
              const meta = CATEGORY_META[product.category] || CATEGORY_META.Default;

              // Cart item lookup
              const inCartItem = cartItems.find((i) => i.productId === product.productId);
              const inCartQty = inCartItem ? inCartItem.quantity : 0;

              return (
                <div
                  key={product.productId}
                  className="bg-white border border-[#e8e8e8] hover:border-[#0c831f]/40 hover:shadow-md rounded-2xl p-3 flex flex-col justify-between transition-all group relative"
                >
                  <div>
                    {/* Top row: ⏱ 10 MINS tag + Live stock indicator */}
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        <Clock className="w-2.5 h-2.5 text-[#0c831f]" />
                        10 MINS
                      </span>

                      {isOutOfStock ? (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                          Out of stock
                        </span>
                      ) : isLowStock ? (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                          Only {availableStock} left
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400">
                          {availableStock} in store
                        </span>
                      )}
                    </div>

                    {/* Product Graphic Placeholder (Blinkit style clean visual) */}
                    <div className="h-28 rounded-xl bg-slate-50 flex items-center justify-center text-4xl select-none group-hover:scale-102 transition-transform">
                      {meta.icon}
                    </div>

                    {/* Product Title */}
                    <h4 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 mt-2.5">
                      {product.name}
                    </h4>

                    {/* Product Quantity/Weight tag */}
                    <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                      SKU #{product.productId} · 1 unit
                    </div>
                  </div>

                  {/* Price and Blinkit ADD button */}
                  <div className="mt-3.5 pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">
                        ${Number(product.price).toFixed(2)}
                      </div>
                    </div>

                    <div>
                      {isOutOfStock ? (
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg select-none">
                          SOLD OUT
                        </span>
                      ) : inCartQty > 0 ? (
                        /* Blinkit signature green stepper button */
                        <div className="bg-[#0c831f] text-white flex items-center font-black text-xs rounded-lg shadow-xs overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.productId, inCartQty - 1)}
                            className="px-2.5 py-1.5 hover:bg-[#076116] transition-colors"
                            aria-label="Decrease quantity"
                          >
                            -
                          </button>
                          <span className="px-1.5 py-1.5 text-xs font-black min-w-[18px] text-center">
                            {inCartQty}
                          </span>
                          <button
                            type="button"
                            disabled={inCartQty >= availableStock}
                            onClick={() => updateQuantity(product.productId, inCartQty + 1)}
                            className="px-2.5 py-1.5 hover:bg-[#076116] transition-colors disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        /* Blinkit signature white button with green border */
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(product, 1, availableStock);
                            if (onNotify) {
                              onNotify({
                                type: 'success',
                                message: `Added ${product.name} to cart`,
                              });
                            }
                          }}
                          className="bg-white hover:bg-[#0c831f] text-[#0c831f] hover:text-white border border-[#0c831f] font-black text-xs px-4 py-1.5 rounded-lg transition-all shadow-2xs uppercase tracking-wider active:scale-95"
                        >
                          ADD
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Bottom Cart Pill (Blinkit Signature feature) */}
      {totalCount > 0 && onOpenCart && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-11/12 max-w-lg animate-bounce-in">
          <div
            onClick={onOpenCart}
            className="bg-[#0c831f] hover:bg-[#076116] text-white p-3.5 px-5 rounded-2xl shadow-xl flex items-center justify-between cursor-pointer transition-all active:scale-99 border border-emerald-500"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center font-bold">
                <ShoppingBag className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-black tracking-tight uppercase">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'} in GroKart
                </div>
                <div className="text-sm font-extrabold text-emerald-100 leading-none">
                  ${totalAmount.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl">
              <span>View Cart</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
