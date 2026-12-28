import { desc } from "drizzle-orm";
import { OrdersTable, type OrderRow } from "@/components/admin/orders-table";
import { formatMad } from "@/core/pricing";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/server/auth";

const WEEK_MS = 7 * 86_400_000;
/** Formatted here, because browsers and Node.js abbreviate months differently. */
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Casablanca",
});
const SHOWN_ORDERS = 200;

export default async function OrdersPage() {
  await requireAdmin();
  const rows = await db().select().from(orders).orderBy(desc(orders.createdAt)).limit(SHOWN_ORDERS);
  const since = new Date().getTime() - WEEK_MS;
  const week = rows.filter((o) => o.createdAt.getTime() > since && o.status !== "cancelled");
  const facts = [
    ["Waiting for confirmation", String(rows.filter((o) => o.status === "new").length)],
    [
      "To prepare or ship",
      String(rows.filter((o) => o.status === "confirmed" || o.status === "preparing").length),
    ],
    ["Orders, last 7 days", String(week.length)],
    ["Order value, last 7 days", formatMad(week.reduce((sum, o) => sum + o.total, 0))],
  ];
  const list: OrderRow[] = rows.map((o) => ({
    id: o.id,
    number: o.number,
    date: o.createdAt.toISOString(),
    placed: DATE.format(o.createdAt),
    customer: o.customerName,
    city: o.city,
    status: o.status,
    total: o.total,
    deliveryFee: o.deliveryFee,
    note: o.note,
    contact: [o.phone, o.address].filter(Boolean).join(", ") || null,
    lines: o.lines.map((l) => ({
      text: `${l.quantity} x ${l.title}, ${l.format}`,
      details: l.details ?? null,
      amount: l.quantity * l.unitPrice,
    })),
  }));
  return (
    <>
      <h1 className="text-xl">Orders</h1>
      <dl className="mt-5 grid grid-cols-2 border-y border-line lg:grid-cols-4">
        {facts.map(([term, value]) => (
          <div
            key={term}
            className="py-4 pr-4 lg:border-l lg:border-line lg:pl-5 lg:first:border-0 lg:first:pl-0"
          >
            <dt className="text-xs text-soft">{term}</dt>
            <dd className="font-display text-xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <OrdersTable orders={list} />
    </>
  );
}
