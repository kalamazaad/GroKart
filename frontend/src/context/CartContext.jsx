import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { cartApi } from '../services/api';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const cartStorageKey = user ? `grokart_cart_${user.userId}` : 'grokart_cart_guest';

  const [items, setItems] = useState(() => {
    try {
      const stored = localStorage.getItem(cartStorageKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [isLoadingBackend, setIsLoadingBackend] = useState(false);

  // Synchronize with backend Cart Service when authenticated
  const fetchBackendCart = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setIsLoadingBackend(true);
      const summary = await cartApi.getCart();
      if (summary && Array.isArray(summary.items)) {
        const formatted = summary.items.map((i) => ({
          productId: i.productId,
          name: i.productName || i.name,
          category: i.category || 'General',
          price: Number(i.price),
          quantity: i.quantity,
          availableStock: 99,
        }));
        setItems(formatted);
        localStorage.setItem(cartStorageKey, JSON.stringify(formatted));
      }
    } catch (e) {
      console.warn('Backend cart service not reachable, using cached cart:', e.message);
    } finally {
      setIsLoadingBackend(false);
    }
  }, [isAuthenticated, cartStorageKey]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchBackendCart();
    } else {
      try {
        const stored = localStorage.getItem(cartStorageKey);
        setItems(stored ? JSON.parse(stored) : []);
      } catch {
        setItems([]);
      }
    }
  }, [isAuthenticated, cartStorageKey, fetchBackendCart]);

  // Persist locally
  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to persist cart locally', e);
    }
  }, [items, cartStorageKey]);

  const addToCart = async (product, qty = 1, availableStock = 999) => {
    // 1. Optimistic Local Update
    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.productId === product.productId);
      if (existingIndex > -1) {
        const existing = prev[existingIndex];
        const newQty = Math.min(existing.quantity + qty, availableStock);
        const updated = [...prev];
        updated[existingIndex] = {
          ...existing,
          quantity: newQty,
          availableStock,
        };
        return updated;
      } else {
        const initialQty = Math.min(qty, availableStock);
        return [
          ...prev,
          {
            productId: product.productId,
            name: product.name,
            category: product.category,
            price: Number(product.price),
            quantity: initialQty,
            availableStock,
          },
        ];
      }
    });

    // 2. Call Cart Service (Port 8086 via Gateway)
    if (isAuthenticated) {
      try {
        await cartApi.addItem(
          product.productId,
          qty,
          product.name,
          product.price,
          product.category
        );
      } catch (err) {
        console.warn('Failed to sync added item with Cart Service:', err.message);
      }
    }
  };

  const updateQuantity = async (productId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          const clamped = item.availableStock ? Math.min(newQty, item.availableStock) : newQty;
          return { ...item, quantity: clamped };
        }
        return item;
      })
    );

    if (isAuthenticated) {
      try {
        await cartApi.updateQuantity(productId, newQty);
      } catch (err) {
        console.warn('Failed to update quantity with Cart Service:', err.message);
      }
    }
  };

  const removeFromCart = async (productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));

    if (isAuthenticated) {
      try {
        await cartApi.removeItem(productId);
      } catch (err) {
        console.warn('Failed to remove item from Cart Service:', err.message);
      }
    }
  };

  const clearCart = async () => {
    setItems([]);
    if (isAuthenticated) {
      try {
        await cartApi.clearCart();
      } catch (err) {
        console.warn('Failed to clear Cart Service:', err.message);
      }
    }
  };

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const value = {
    items,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalCount,
    totalAmount,
    isLoadingBackend,
    fetchBackendCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
