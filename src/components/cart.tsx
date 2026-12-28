"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { addLine, CartSchema, setLineQuantity, type CartLine } from "@/core/cart";

const STORAGE_KEY = "leafy-cart";
const EMPTY: CartLine[] = [];
let lines: CartLine[] | null = null;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  if (lines) return lines;
  try {
    lines = CartSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));
  } catch {
    // Storage is blocked or holds something else: start empty.
    lines = EMPTY;
  }
  return lines;
}

function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing: the cart lives until the tab closes.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    lines = null;
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

const actions = {
  add: (line: CartLine) => write(addLine(read(), line)),
  setQuantity: (key: string, quantity: number) => write(setLineQuantity(read(), key, quantity)),
  clear: () => write(EMPTY),
};

type Cart = typeof actions & { lines: CartLine[]; count: number; ready: boolean };
const CartContext = createContext<Cart | null>(null);

const never = () => () => undefined;

export function CartProvider({ children }: { children: ReactNode }) {
  const current = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const value = useMemo(
    () => ({
      ...actions,
      lines: current,
      count: current.reduce((sum, line) => sum + line.quantity, 0),
      ready,
    }),
    [current, ready],
  );
  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): Cart {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart must be used inside CartProvider");
  return cart;
}
