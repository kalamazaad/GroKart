import React, { useState, useEffect, useMemo } from 'react';
import { Search, ShoppingBag, Sparkles, AlertCircle, RefreshCw, Layers, Star, Bell, Check, Flame, ArrowUpDown } from 'lucide-react';
import { productsApi, inventoryApi, notificationsApi } from '../services/api';
import { useCart } from '../context/CartContext';
import { getProductImageUrl } from '../utils/productImages';

const CATEGORY_ICONS = {
  'Electronics': '⚡',
  'Fashion': '👔',
  'Home & Kitchen': '🍳',
  'Gourmet': '🍷',
  'Bakery': '🥐',
  'Dairy': '🧀',
  'Wellness': '🌿',
  'All': '✨',
};

export default function CustomerCatalog({ onNotify, searchTerm = '', onOpenCart }) {
  const [products, setProducts] = useState([]);
  const [inventoryMap, setInventoryMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('default');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [subscribingId, setSubscribingId] = useState(null);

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

  // Handle stock refill notification subscription for customers
  const handleNotifyMe = async (productId, productName) => {
    setSubscribingId(productId);
    try {
      await notificationsApi.subscribe(productId);
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Subscribed! We will alert you the moment "${productName}" is restocked.`,
        });
      }
    } catch (err) {
      if (onNotify) {
        onNotify({
          type: 'error',
          message: err.message || 'Could not subscribe to stock refill alert.',
        });
      }
    } finally {
      setSubscribingId(null);
    }
  };

  // Filtered & sorted products
  const processedProducts = useMemo(() => {
    let result = products.filter((p) => {
      const matchesSearch =
        !searchTerm ||
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(p.productId).includes(searchTerm);
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const stock = inventoryMap[p.productId] !== undefined ? inventoryMap[p.productId] : (p.stockQuantity || 0);
      const matchesStock = !inStockOnly || stock > 0;
      return matchesSearch && matchesCat && matchesStock;
    });

    if (sortBy === 'price-low') {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, searchTerm, selectedCategory, inventoryMap, inStockOnly, sortBy]);

  return (
    <div className="space-y-8 pb-20">
      
      {/* Modern E-Commerce Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 text-white p-6 sm:p-10 shadow-xl">
        <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -top-10 w-60 h-60 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>GroKart Prime Marketplace · Curated Collections</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
              Premium Electronics, Fashion & Artisan Goods
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Explore authentic verified products with synchronized warehouse stock reservation and automated refill management.
            </p>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3">
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold text-white transition-all backdrop-blur-md cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Live Stock</span>
            </button>
            <div className="text-right text-xs text-indigo-300/80 font-mono">
              <span>{products.length} Products Cataloged</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Category Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-4">
        
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0 scrollbar-none">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const icon = CATEGORY_ICONS[cat] || '🏷️';
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-2 ring-indigo-600/20'
                    : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                <span>{icon}</span>
                <span>{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Sort & In-Stock Filter Controls */}
        <div className="flex items-center gap-3 w-full lg:w-auto justify-between lg:justify-end">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
            />
            <span>In-Stock Only</span>
          </label>

          <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-1.5 border border-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs font-bold bg-transparent border-none text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="default">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Alphabetical</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-medium text-rose-800 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent" />
          <p className="text-xs font-bold text-slate-400">Loading verified inventory...</p>
        </div>
      ) : processedProducts.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-2xl text-slate-400">
            🔍
          </div>
          <h3 className="font-bold text-slate-800 text-sm">No products found</h3>
          <p className="text-xs text-slate-400">
            Try adjusting your search keywords or filter criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {processedProducts.map((p) => {
            const stock = inventoryMap[p.productId] !== undefined ? inventoryMap[p.productId] : (p.stockQuantity || 0);
            const inCart = cartItems[p.productId] || 0;
            const isOutOfStock = stock <= 0;
            const isLowStock = stock > 0 && stock <= 5;
            const imageUrl = getProductImageUrl(p.name, p.category);
            const priceNum = Number(p.price);
            const originalPrice = (priceNum * 1.2).toFixed(2);

            return (
              <div
                key={p.productId}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-500/50 hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden relative"
              >
                {/* Image Section */}
                <div className="relative w-full h-48 bg-slate-100 overflow-hidden">
                  <img
                    src={imageUrl}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />

                  {/* Category Pill Tag */}
                  <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                    {p.category || 'General'}
                  </div>

                  {/* Stock Alert Pill */}
                  {isOutOfStock ? (
                    <div className="absolute top-3 right-3 bg-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-sm">
                      Sold Out
                    </div>
                  ) : isLowStock ? (
                    <div className="absolute top-3 right-3 bg-amber-500 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide flex items-center gap-1 shadow-sm animate-pulse">
                      <Flame className="w-3 h-3" />
                      Only {stock} Left
                    </div>
                  ) : (
                    <div className="absolute top-3 right-3 bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      In Stock
                    </div>
                  )}
                </div>

                {/* Details Section */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    {/* Ratings */}
                    <div className="flex items-center gap-1 text-amber-500 text-xs mb-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-slate-800 text-[11px]">4.8</span>
                      <span className="text-slate-400 text-[10px] font-medium">(120+ reviews)</span>
                    </div>

                    {/* Title */}
                    <h3 className="font-extrabold text-slate-900 text-sm line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors">
                      {p.name}
                    </h3>

                    {/* Stock level indicator */}
                    <div className="mt-2 text-[11px] font-mono text-slate-400">
                      Warehouse Stock: <span className="font-bold text-slate-700">{stock} units</span>
                    </div>
                  </div>

                  {/* Price & Action */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-base font-black text-slate-900">
                        ${priceNum.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400 line-through">
                        ${originalPrice}
                      </div>
                    </div>

                    {/* Actions */}
                    {isOutOfStock ? (
                      <button
                        onClick={() => handleNotifyMe(p.productId, p.name)}
                        disabled={subscribingId === p.productId}
                        title="Subscribe to low stock refill notification"
                        className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition-all cursor-pointer border border-indigo-200"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>{subscribingId === p.productId ? 'Saving...' : 'Notify Me'}</span>
                      </button>
                    ) : inCart > 0 ? (
                      <div className="inline-flex items-center gap-2 bg-indigo-600 text-white rounded-xl px-2 py-1 shadow-md shadow-indigo-600/25">
                        <button
                          onClick={() => updateQuantity(p.productId, inCart - 1)}
                          className="w-6 h-6 flex items-center justify-center font-bold hover:bg-white/20 rounded-lg cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono font-bold text-xs min-w-[12px] text-center">
                          {inCart}
                        </span>
                        <button
                          onClick={() => {
                            if (inCart < stock) {
                              updateQuantity(p.productId, inCart + 1);
                            } else {
                              onNotify && onNotify({ type: 'error', message: `Only ${stock} units available in stock.` });
                            }
                          }}
                          className="w-6 h-6 flex items-center justify-center font-bold hover:bg-white/20 rounded-lg cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          addToCart(p, 1);
                          if (onNotify) {
                            onNotify({ type: 'success', message: `Added ${p.name} to cart.` });
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 hover:shadow-lg transition-all cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
