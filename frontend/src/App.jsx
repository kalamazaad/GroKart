import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import StatusBanner from './components/StatusBanner';
import CustomerCatalog from './components/CustomerCatalog';
import CustomerOrders from './components/CustomerOrders';
import CartDrawer from './components/CartDrawer';
import AdminProducts from './components/AdminProducts';
import AdminInventory from './components/AdminInventory';
import AdminOrders from './components/AdminOrders';
import AdminUsers from './components/AdminUsers';
import AdminNotifications from './components/AdminNotifications';
import AuthModal from './components/AuthModal';
import Toast from './components/Toast';
import { checkGatewayHealth, TARGET_BACKEND } from './services/api';

function AppContent() {
  const { isAuthenticated, isAdmin, isCustomer, user } = useAuth();

  // Active view tab
  const [activeTab, setActiveTab] = useState('catalog');

  // Search query
  const [searchTerm, setSearchTerm] = useState('');

  // Gateway status
  const [isGatewayOnline, setIsGatewayOnline] = useState(true);
  const [checkingGateway, setCheckingGateway] = useState(false);

  // Cart drawer
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Toast notifications
  const [toast, setToast] = useState(null);

  // When role changes, ensure active tab matches role
  useEffect(() => {
    if (isAdmin) {
      if (['catalog', 'my-orders'].includes(activeTab)) {
        setActiveTab('products');
      }
    } else if (isCustomer) {
      if (['products', 'inventory', 'notifications', 'all-orders', 'users'].includes(activeTab)) {
        setActiveTab('catalog');
      }
    }
  }, [isAdmin, isCustomer]);

  // Periodic gateway health check
  const verifyGateway = async () => {
    setCheckingGateway(true);
    const online = await checkGatewayHealth();
    setIsGatewayOnline(online);
    setCheckingGateway(false);
  };

  useEffect(() => {
    verifyGateway();
    const interval = setInterval(verifyGateway, 20000);
    return () => clearInterval(interval);
  }, []);

  const showToast = (toastObj) => {
    setToast(toastObj);
    setTimeout(() => {
      setToast((current) => (current === toastObj ? null : current));
    }, 4000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 font-sans">
      {/* Gateway status banner if disconnected */}
      <StatusBanner
        isOnline={isGatewayOnline}
        onRetry={verifyGateway}
        checking={checkingGateway}
      />

      {/* Main navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isGatewayOnline={isGatewayOnline}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => {}}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!isAuthenticated ? (
          <AuthModal onNotify={showToast} />
        ) : (
          <>
            {/* Customer Views */}
            {isCustomer && (
              <>
                {activeTab === 'catalog' && (
                  <CustomerCatalog
                    onNotify={showToast}
                    searchTerm={searchTerm}
                    onOpenCart={() => setIsCartOpen(true)}
                  />
                )}
                {activeTab === 'my-orders' && (
                  <CustomerOrders
                    onBrowseCatalog={() => setActiveTab('catalog')}
                    onNotify={showToast}
                  />
                )}
              </>
            )}

            {/* Admin Views */}
            {isAdmin && (
              <>
                {activeTab === 'products' && (
                  <AdminProducts onNotify={showToast} />
                )}
                {activeTab === 'inventory' && (
                  <AdminInventory onNotify={showToast} />
                )}
                {activeTab === 'notifications' && (
                  <AdminNotifications onNotify={showToast} />
                )}
                {activeTab === 'all-orders' && (
                  <AdminOrders onNotify={showToast} />
                )}
                {activeTab === 'users' && (
                  <AdminUsers onNotify={showToast} />
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Cart Drawer for customers */}
      {isCustomer && (
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          onViewOrders={() => {
            setIsCartOpen(false);
            setActiveTab('my-orders');
          }}
          onNotify={showToast}
        />
      )}

      {/* Floating Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Modern E-Commerce Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-black text-slate-900 tracking-tight text-sm">GroKart Prime</span>
            <span>·</span>
            <span>Curated E-Commerce Marketplace & Automated Inventory Dispatch</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400 font-medium font-mono text-[11px]">
            <span>Gateway: {TARGET_BACKEND}</span>
            <span>•</span>
            <span>Database: PostgreSQL (grokart)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </AuthProvider>
  );
}
