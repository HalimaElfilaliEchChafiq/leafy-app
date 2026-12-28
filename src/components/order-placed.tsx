"use client";

import { useEffect } from "react";
import { useCart } from "./cart";

/** The order is stored, so the cart can be emptied. Runs once per order in this browser. */
export function EmptyCart({ token }: { token: string }) {
  const { clear } = useCart();
  useEffect(() => {
    const key = `leafy-order-${token}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Without storage the cart lives in memory only.
    }
    clear();
  }, [token, clear]);
  return null;
}
