import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { PageHeading } from "@/components/ui";
import { env } from "@/server/env";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <PageHeading title="Checkout">
        <p>Pay in cash when your order arrives. You confirm it with a WhatsApp message.</p>
      </PageHeading>
      <CheckoutForm live={env().STORE_MODE === "live"} />
    </>
  );
}
