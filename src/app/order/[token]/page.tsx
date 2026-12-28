import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyCart } from "@/components/order-placed";
import { PhonePreview } from "@/components/phone-preview";
import { ButtonLink } from "@/components/ui";
import { ORDER_STATUSES, whatsappLink, whatsappMessage } from "@/core/order";
import { formatMad } from "@/core/pricing";
import { findOrder } from "@/server/checkout";
import { env } from "@/server/env";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
  referrer: "no-referrer",
};

const PATH = ORDER_STATUSES.filter((s) => s !== "cancelled");
const LABELS = {
  new: "Received",
  confirmed: "Confirmed",
  preparing: "Being prepared",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
} as const;

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const order = await findOrder((await params).token);
  if (!order) notFound();
  const message = whatsappMessage({ ...order });
  const reached = PATH.indexOf(order.status as (typeof PATH)[number]);
  return (
    <div className="shell grid gap-12 pt-12 pb-24 lg:grid-cols-[1.5fr_1fr] lg:gap-20 lg:pt-20">
      <EmptyCart token={order.token} />
      <div>
        <h1 className="text-2xl md:text-[3.5rem]">Thank you, {order.customerName}</h1>
        <p className="mt-4 max-w-prose text-soft">
          Order <strong className="text-ink">{order.number}</strong> is received. Send the prepared
          message to confirm it. Keep this page: it shows the status of your order.
        </p>
        {env().STORE_MODE === "demo" && (
          <p className="mt-4 text-sm text-soft">
            <strong className="text-ink">Demonstration store.</strong> This order will not be
            processed or delivered.
          </p>
        )}
        <ButtonLink
          href={whatsappLink(env().STORE_WHATSAPP_NUMBER, message)}
          target="_blank"
          rel="noreferrer"
          className="mt-6"
        >
          Confirm on WhatsApp
        </ButtonLink>

        <h2 className="mt-12 text-xl">Status</h2>
        {order.status === "cancelled" ? (
          <p className="mt-4">This order was cancelled.</p>
        ) : (
          <ol className="mt-5 grid grid-cols-5 gap-1 sm:gap-2">
            {PATH.map((status, index) => (
              <li
                key={status}
                aria-current={index === reached ? "step" : undefined}
                className={`border-t-2 pt-2 text-xs sm:text-sm ${index <= reached ? "border-forest font-bold" : "border-line text-soft"}`}
              >
                {LABELS[status]}
              </li>
            ))}
          </ol>
        )}

        <h2 className="mt-12 text-xl">Summary</h2>
        <ul className="mt-4 border-t border-line text-sm">
          {order.lines.map((line) => (
            <li
              key={line.title + line.format}
              className="flex justify-between gap-6 border-b border-line py-3"
            >
              <span>
                {line.quantity} x {line.title}, {line.format}
                {line.details && <span className="block text-soft">{line.details}</span>}
              </span>
              <span className="shrink-0 whitespace-nowrap tabular-nums">
                {formatMad(line.quantity * line.unitPrice)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt>Delivery to {order.city}</dt>
            <dd>{order.deliveryFee === 0 ? "Free" : formatMad(order.deliveryFee)}</dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="text-base">Total, cash on delivery</dt>
            <dd className="text-xl tabular-nums">{formatMad(order.total)}</dd>
          </div>
        </dl>
      </div>
      <PhonePreview message={message} />
    </div>
  );
}
