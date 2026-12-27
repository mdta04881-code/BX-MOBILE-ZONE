import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem } from '../types/marketplace.ts';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalBdt: number;
  addToCart: (item: CartItem) => void;
  removeFromCart: (key: string) => void;
  updateQty: (key: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_KEY = 'bx_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addToCart = useCallback((next: CartItem) => {
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.key === next.key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: Math.min(99, copy[idx].quantity + next.quantity) };
        return copy;
      }
      return [...prev, { ...next, quantity: Math.max(1, Math.min(99, next.quantity)) }];
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setItems((prev) => prev.filter((x) => x.key !== key));
  }, []);

  const updateQty = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((x) => x.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((x) => (x.key === key ? { ...x, quantity: Math.min(99, Math.round(quantity)) } : x)),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const itemCount = useMemo(() => items.reduce((s, x) => s + x.quantity, 0), [items]);
  const subtotalBdt = useMemo(
    () => items.reduce((s, x) => s + x.unitPriceBdt * x.quantity, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{ items, itemCount, subtotalBdt, addToCart, removeFromCart, updateQty, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
