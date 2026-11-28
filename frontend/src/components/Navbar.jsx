import React, { useState, useEffect } from 'react';
import { ShoppingBag, Package, Layers, Users, LogOut, Clock, MapPin, ChevronDown, Shield, Search, Bell, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { notificationsApi, TARGET_BACKEND } from '../services/api';

export default function Navbar({
  activeTab,
  setActiveTab,
  isGatewayOnline,
  onOpenCart,
  onOpenAuth,
  searchTerm,
  setSearchTerm,
}) {
  const { user, isAuthenticated, isAdmin, isCustomer, logout } = useAuth();
  const { totalCount, totalAmount } = useCart();
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);

  // Poll active notification alerts for the admin badge
  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      const fetchAlerts = async () => {
        try {
          const active = await notificationsApi.getActive();
          if (Array.isArray(active)) {
            setActiveAlertsCount(active.length);
          }
        } catch {
          // ignore error
        }
      };
      fetchAlerts();
      const interval = setInterval(fetchAlerts, 15000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, isAdmin]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Logo & Platform Badge */}
          <div className="flex items-center gap-5 flex-shrink-0">
            <div
              className="cursor-pointer select-none flex items-center gap-2"
              onClick={() => setActiveTab(isAdmin ? 'products' : 'catalog')}
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-violet-800 text-white font-black text-xl flex items-center justify-center shadow-md shadow-indigo-600/30">
                G
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-slate-900 text-xl tracking-tight">GroKart</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wider">
                    Prime
                  </span>
                </div>
                <div className="text-[10px] font-medium text-slate-400 hidden sm:block">
                  Curated E-Commerce Marketplace
                </div>
              </div>
            </div>
          </div>

          {/* Central Search Bar (Customer browsing) */}
          {(!isAuthenticated || isCustomer) && setSearchTerm && (
            <div className="flex-1 max-w-xl mx-2 hidden md:block">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder='Search "MacBook", "Headphones", "Coffee", "Shirt", "Honey"...'
                  value={searchTerm || ''}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-100/70 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-indigo-600 rounded-2xl focus:outline-none transition-all placeholder:text-slate-400 text-slate-800 font-medium"
                />
              </div>
            </div>
          )}

          {/* Admin Navigation Links */}
          {isAuthenticated && isAdmin && (
            <nav className="hidden md:flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-2xl border border-slate-200/80">
              <button
                onClick={() => setActiveTab('products')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'products'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Package className="w-3.5 h-3.5 text-indigo-600" />
                <span>Products</span>
              </button>

              <button
                onClick={() => setActiveTab('inventory')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'inventory'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                <span>Inventory</span>
              </button>

              <button
                onClick={() => setActiveTab('notifications')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
                  activeTab === 'notifications'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Bell className="w-3.5 h-3.5 text-indigo-600" />
                <span>Refill Alerts</span>
                {activeAlertsCount > 0 && (
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-rose-600 text-white font-black text-[10px] ml-1 shadow-xs animate-pulse">
                    {activeAlertsCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('all-orders')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'all-orders'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
                <span>Orders</span>
              </button>

              <button
                onClick={() => setActiveTab('users')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'users'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                <span>Users</span>
              </button>
            </nav>
          )}

          {/* Customer Navigation Links */}
          {isAuthenticated && isCustomer && (
            <div className="hidden md:flex items-center gap-2">
              <button
                onClick={() => setActiveTab('catalog')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'catalog'
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Store</span>
              </button>

              <button
                onClick={() => setActiveTab('my-orders')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'my-orders'
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>My Orders</span>
              </button>
            </div>
          )}

          {/* Right actions (User info, Cart button, Logout) */}
          <div className="flex items-center gap-3">
            {/* Cart Button (for customers) */}
            {isCustomer && (
              <button
                onClick={onOpenCart}
                className="relative inline-flex items-center gap-2.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-indigo-600/25 cursor-pointer select-none"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {totalCount > 0 ? `${totalCount} items` : 'My Cart'}
                </span>
                {totalCount > 0 && (
                  <span className="bg-white/20 px-2 py-0.5 rounded-lg text-[11px] font-black">
                    ${totalAmount.toFixed(2)}
                  </span>
                )}
              </button>
            )}

            {/* User Profile / Logout */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-slate-900 leading-tight">
                    {user?.name || user?.email?.split('@')[0]}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 flex items-center justify-end gap-1">
                    {isAdmin && <Shield className="w-3 h-3 text-indigo-600" />}
                    <span>{user?.role}</span>
                  </div>
                </div>

                <button
                  onClick={logout}
                  title="Logout"
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="inline-flex items-center px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/25 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile search bar if on catalog */}
      {(!isAuthenticated || isCustomer) && setSearchTerm && (
        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder='Search products...'
              value={searchTerm || ''}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-100 rounded-xl focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>
      )}

      {/* Mobile nav tabs */}
      {isAuthenticated && (
        <div className="md:hidden border-t border-slate-100 bg-white px-3 py-2 flex items-center justify-around text-xs">
          {isCustomer && (
            <>
              <button
                onClick={() => setActiveTab('catalog')}
                className={`py-1.5 px-3 font-bold rounded-lg ${
                  activeTab === 'catalog' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                Store
              </button>
              <button
                onClick={() => setActiveTab('my-orders')}
                className={`py-1.5 px-3 font-bold rounded-lg ${
                  activeTab === 'my-orders' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                My Orders
              </button>
            </>
          )}
          {isAdmin && (
            <>
              <button
                onClick={() => setActiveTab('products')}
                className={`py-1 px-2 font-bold ${
                  activeTab === 'products' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-600'
                }`}
              >
                Products
              </button>
              <button
                onClick={() => setActiveTab('inventory')}
                className={`py-1 px-2 font-bold ${
                  activeTab === 'inventory' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-600'
                }`}
              >
                Stock
              </button>
              <button
                onClick={() => setActiveTab('notifications')}
                className={`py-1 px-2 font-bold relative ${
                  activeTab === 'notifications' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-600'
                }`}
              >
                Alerts
                {activeAlertsCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-rose-600 inline-block ml-0.5" />
                )}
              </button>
              <button
                onClick={() => setActiveTab('all-orders')}
                className={`py-1 px-2 font-bold ${
                  activeTab === 'all-orders' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-600'
                }`}
              >
                Orders
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`py-1 px-2 font-bold ${
                  activeTab === 'users' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-600'
                }`}
              >
                Users
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
