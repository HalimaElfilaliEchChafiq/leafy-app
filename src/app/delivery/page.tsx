import type { Metadata } from "next";
import { ButtonLink, PageHeading } from "@/components/ui";
import { formatMad } from "@/core/pricing";
import { loadPolicies } from "@/server/content";

export const metadata: Metadata = {
  title: "Delivery and returns",
  description: "Free delivery in Fès and Meknès, cash on delivery everywhere in Morocco.",
  alternates: { canonical: "/delivery" },
};

export default function DeliveryPage() {
  const { delivery, payment, returns } = loadPolicies();
  const rows = [
    [delivery.free_cities.join(" and "), "Free"],
    [
      "Elsewhere in Morocco",
      `${formatMad(delivery.flat_fee)}, free from ${formatMad(delivery.free_from)}`,
    ],
    ["Delivery time", delivery.estimate],
    ["Payment", payment],
    ["Returns", `${returns.condition}, within ${returns.days} days`],
  ];
  return (
    <>
      <PageHeading title="Delivery and returns" />
      <div className="shell pb-24">
        <dl className="max-w-3xl border-t border-forest">
          {rows.map(([term, value]) => (
            <div
              key={term}
              className="grid gap-1 border-b border-line py-5 sm:grid-cols-[1fr_1.4fr]"
            >
              <dt className="font-bold">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 max-w-prose text-soft">
          To order, fill in the checkout form, then send the WhatsApp message that the store
          prepares for you. There is no online card payment.
        </p>
        <ButtonLink href="/shop" className="mt-8">
          See all oils
        </ButtonLink>
      </div>
    </>
  );
}
