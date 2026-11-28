import React from 'react';
import { ShoppingBag, Package, Layers, Users, LogOut, Clock, MapPin, ChevronDown, Shield, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { TARGET_BACKEND } from '../services/api';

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

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#e8e8e8] shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Logo & Delivery Location (Blinkit style) */}
          <div className="flex items-center gap-6 flex-shrink-0">
            {/* GroKart Logo */}
            <div
              className="cursor-pointer select-none flex items-center gap-1.5"
              onClick={() => setActiveTab(isAdmin ? 'products' : 'catalog')}
            >
              <div className="bg-[#f8cb46] text-black font-black text-2xl tracking-tighter px-3 py-1 rounded-xl shadow-xs">
                Gro<span className="text-[#0c831f]">Kart</span>
              </div>
            </div>

            {/* Delivery in 10 mins pill */}
            <div className="hidden lg:flex flex-col text-left pl-4 border-l border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 tracking-tight">
                <Clock className="w-3.5 h-3.5 text-[#0c831f]" />
                <span>Delivery in 10 minutes</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium cursor-pointer hover:text-slate-800">
                <MapPin className="w-3 h-3 text-slate-400" />
                <span>Dark Store Hub #04 · Express Fulfillment</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Central Search Bar (Only shown for customer browsing) */}
          {(!isAuthenticated || isCustomer) && setSearchTerm && (
            <div className="flex-1 max-w-xl mx-2 hidden md:block">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder='Search "milk", "bread", "butter", "chips", "cold drinks"...'
                  value={searchTerm || ''}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 hover:bg-slate-100 focus:bg-white border border-[#e8e8e8] focus:border-[#0c831f] rounded-xl focus:outline-none transition-all placeholder:text-slate-400 text-slate-800 font-medium"
                />
              </div>
            </div>
          )}

          {/* Admin Navigation Links */}
          {isAuthenticated && isAdmin && (
            <nav className="hidden md:flex items-center gap-1">
              <button
                onClick={() => setActiveTab('products')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTab === 'products'
                    ? 'bg-[#0c831f] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                Products
              </button>
              <button
                onClick={() => setActiveTab('inventory')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTab === 'inventory'
                    ? 'bg-[#0c831f] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Dark-Store Stock
              </button>
              <button
                onClick={() => setActiveTab('all-orders')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTab === 'all-orders'
                    ? 'bg-[#0c831f] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                All Orders
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTab === 'users'
                    ? 'bg-[#0c831f] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Users
              </button>
            </nav>
          )}

          {/* Customer Navigation Links */}
          {isAuthenticated && isCustomer && (
            <div className="hidden md:flex items-center gap-2">
              <button
                onClick={() => setActiveTab('my-orders')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTab === 'my-orders'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                My Orders
              </button>
            </div>
          )}

          {/* Right Controls: Gateway Pill, Cart, User Profile */}
          <div className="flex items-center gap-3">
            {/* Backend Gateway indicator */}
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                isGatewayOnline
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
              title={isGatewayOnline ? `Backend connected: ${TARGET_BACKEND}` : `Backend unreachable/sleeping: ${TARGET_BACKEND}`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isGatewayOnline ? 'bg-[#0c831f] animate-pulse' : 'bg-amber-500'
                }`}
              />
              <span className="hidden xl:inline">{isGatewayOnline ? 'Backend Online' : 'Backend Offline'}</span>
            </div>

            {/* Signature Blinkit Green Cart Button (for Customer) */}
            {isCustomer && (
              <button
                onClick={onOpenCart}
                className="inline-flex items-center gap-2.5 py-2.5 px-4 rounded-xl bg-[#0c831f] hover:bg-[#076116] text-white font-bold text-sm transition-all shadow-xs active:scale-98"
                aria-label="View Shopping Cart"
              >
                <ShoppingBag className="w-5 h-5 flex-shrink-0" />
                <div className="flex flex-col text-left leading-tight">
                  {totalCount > 0 ? (
                    <>
                      <span className="text-xs font-black tracking-tight">{totalCount} {totalCount === 1 ? 'item' : 'items'}</span>
                      <span className="text-[11px] font-semibold text-emerald-100">${totalAmount.toFixed(2)}</span>
                    </>
                  ) : (
                    <span className="text-xs font-bold">My Cart</span>
                  )}
                </div>
              </button>
            )}

            {/* Profile or Login */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="hidden lg:block text-right">
                  <div className="text-xs font-bold text-slate-900 truncate max-w-[140px]">
                    {user?.email}
                  </div>
                  <div className="text-[10px] flex items-center justify-end gap-1">
                    {isAdmin ? (
                      <span className="inline-flex items-center gap-0.5 text-blue-700 font-bold bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                        <Shield className="w-2.5 h-2.5" /> ADMIN
                      </span>
                    ) : (
                      <span className="text-[#0c831f] font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                        CUSTOMER
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={logout}
                  title="Sign Out"
                  className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
                  aria-label="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="inline-flex items-center px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl text-slate-900 bg-[#f8cb46] hover:bg-[#eab728] transition-colors shadow-xs"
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
              placeholder='Search "milk", "bread", "chips"...'
              value={searchTerm || ''}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-[#e8e8e8] rounded-lg focus:outline-none focus:border-[#0c831f]"
            />
          </div>
        </div>
      )}

      {/* Mobile nav tabs */}
      {isAuthenticated && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-2 flex items-center justify-around text-xs">
          {isCustomer && (
            <>
              <button
                onClick={() => setActiveTab('catalog')}
                className={`py-1 px-3 font-bold rounded-lg ${
                  activeTab === 'catalog' ? 'bg-[#0c831f] text-white' : 'text-slate-600'
                }`}
              >
                Store
              </button>
              <button
                onClick={() => setActiveTab('my-orders')}
                className={`py-1 px-3 font-bold rounded-lg ${
                  activeTab === 'my-orders' ? 'bg-[#0c831f] text-white' : 'text-slate-600'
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
                  activeTab === 'products' ? 'text-[#0c831f] border-b-2 border-[#0c831f]' : 'text-slate-600'
                }`}
              >
                Products
              </button>
              <button
                onClick={() => setActiveTab('inventory')}
                className={`py-1 px-2 font-bold ${
                  activeTab === 'inventory' ? 'text-[#0c831f] border-b-2 border-[#0c831f]' : 'text-slate-600'
                }`}
              >
                Stock
              </button>
              <button
                onClick={() => setActiveTab('all-orders')}
                className={`py-1 px-2 font-bold ${
                  activeTab === 'all-orders' ? 'text-[#0c831f] border-b-2 border-[#0c831f]' : 'text-slate-600'
                }`}
              >
                Orders
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`py-1 px-2 font-bold ${
                  activeTab === 'users' ? 'text-[#0c831f] border-b-2 border-[#0c831f]' : 'text-slate-600'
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
