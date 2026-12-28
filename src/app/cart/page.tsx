import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { PageHeading } from "@/components/ui";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <PageHeading title="Your cart" />
      <CartView />
    </>
  );
}
