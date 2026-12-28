"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { Fragment, useActionState, useMemo, useState } from "react";
import { nextStatuses, ORDER_STATUSES, type OrderStatus } from "@/core/order";
import { formatMad } from "@/core/pricing";
import { fold } from "@/core/text";
import { moveOrderAction } from "@/server/admin-actions";

export type OrderRow = {
  id: number;
  number: string;
  date: string;
  placed: string;
  customer: string;
  city: string;
  status: OrderStatus;
  total: number;
  deliveryFee: number;
  note: string | null;
  contact: string | null;
  lines: { text: string; details: string | null; amount: number }[];
};
type SortKey = "number" | "date" | "customer" | "city" | "status" | "total";

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: "number", label: "Order" },
  { key: "date", label: "Placed", className: "max-md:hidden" },
  { key: "customer", label: "Customer" },
  { key: "city", label: "City", className: "max-md:hidden" },
  { key: "status", label: "Status" },
  { key: "total", label: "Total", className: "text-right" },
];
const DOTS: Record<OrderStatus, string> = {
  new: "bg-warning-line",
  confirmed: "bg-info",
  preparing: "bg-gold",
  shipped: "bg-forest",
  delivered: "bg-success",
  cancelled: "bg-danger",
};
const ACTIONS: Record<OrderStatus, string> = {
  new: "New",
  confirmed: "Confirm",
  preparing: "Start preparing",
  shipped: "Mark as shipped",
  delivered: "Mark as delivered",
  cancelled: "Cancel order",
};
const sortValue = (order: OrderRow, key: SortKey) =>
  key === "status" ? ORDER_STATUSES.indexOf(order.status) : order[key];

function Status({ status }: { status: OrderStatus }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className={`size-2 rounded-full ${DOTS[status]}`} />
      <span className="first-letter:uppercase">{status}</span>
    </span>
  );
}

function OrderDetails({ order }: { order: OrderRow }) {
  const [state, action, pending] = useActionState(moveOrderAction, {});
  return (
    <div className="grid gap-6 px-3 py-5 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <ul className="space-y-1.5">
          {order.lines.map((line) => (
            <li key={line.text} className="flex justify-between gap-6">
              <span>
                {line.text}
                {line.details && <span className="block text-soft">{line.details}</span>}
              </span>
              <span className="tabular-nums">{formatMad(line.amount)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-6 text-soft">
            <span>Delivery to {order.city}</span>
            <span>{order.deliveryFee === 0 ? "Free" : formatMad(order.deliveryFee)}</span>
          </li>
        </ul>
        {order.contact && <p className="mt-3">{order.contact}</p>}
        {order.note && <p className="mt-3 text-soft">Note: {order.note}</p>}
      </div>
      <form action={action} className="flex flex-wrap content-start gap-2">
        <input type="hidden" name="id" value={order.id} />
        {nextStatuses(order.status).map((status) => (
          <button
            key={status}
            name="status"
            value={status}
            disabled={pending}
            onClick={(e) => {
              if (
                status === "cancelled" &&
                !window.confirm(`Cancel order ${order.number}? This cannot be undone.`)
              )
                e.preventDefault();
            }}
            className={`min-h-10 rounded-sm px-4 font-bold transition-colors disabled:opacity-50 ${status === "cancelled" ? "border border-line hover:border-danger hover:text-danger" : "bg-forest text-ivory hover:bg-leaf"}`}
          >
            {ACTIONS[status]}
          </button>
        ))}
        {nextStatuses(order.status).length === 0 && (
          <p className="text-soft">Nothing left to do.</p>
        )}
        <p role="status" className={`w-full ${state.error ? "text-danger" : "text-success"}`}>
          {state.error ?? state.ok}
        </p>
      </form>
    </div>
  );
}

export function OrdersTable({ orders }: { orders: OrderRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; down: boolean }>({ key: "date", down: true });
  const [open, setOpen] = useState<number | null>(null);
  const rows = useMemo(() => {
    const wanted = fold(query);
    return orders
      .filter(
        (o) =>
          (status === "all" || o.status === status) &&
          fold(`${o.number} ${o.customer} ${o.city}`).includes(wanted),
      )
      .sort((a, b) => {
        const [x, y] = [sortValue(a, sort.key), sortValue(b, sort.key)];
        const order =
          typeof x === "number" && typeof y === "number"
            ? x - y
            : String(x).localeCompare(String(y)) || a.id - b.id;
        return sort.down ? -order : order;
      });
  }, [orders, query, status, sort]);

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-3">
        <label>
          <span className="sr-only">Search orders</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order, customer or city"
            className="field w-64 placeholder:text-soft"
          />
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus | "all")}
            className="field"
          >
            <option value="all">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0]!.toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="border-b border-forest text-left">
            {COLUMNS.map(({ key, label, className = "" }) => {
              const active = sort.key === key;
              const Arrow = sort.down ? ArrowDown : ArrowUp;
              return (
                <th
                  key={key}
                  scope="col"
                  aria-sort={active ? (sort.down ? "descending" : "ascending") : undefined}
                  className={`px-3 ${className}`}
                >
                  <button
                    type="button"
                    className="inline-flex min-h-10 items-center gap-1 font-bold"
                    onClick={() => setSort({ key, down: active ? !sort.down : false })}
                  >
                    {label}
                    {active && <Arrow aria-hidden strokeWidth={1.75} className="size-3.5" />}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => (
            <Fragment key={order.id}>
              <tr
                className={`border-b border-line ${open === order.id ? "bg-ivory" : "hover:bg-ivory"}`}
              >
                <td className="px-3 whitespace-nowrap">
                  <button
                    type="button"
                    aria-expanded={open === order.id}
                    onClick={() => setOpen(open === order.id ? null : order.id)}
                    className="min-h-10 font-bold tabular-nums underline decoration-line underline-offset-4 hover:decoration-current"
                  >
                    {order.number}
                  </button>
                </td>
                <td className="px-3 whitespace-nowrap tabular-nums max-md:hidden">
                  {order.placed}
                </td>
                <td className="px-3">{order.customer}</td>
                <td className="px-3 max-md:hidden">{order.city}</td>
                <td className="px-3">
                  <Status status={order.status} />
                </td>
                <td className="px-3 text-right whitespace-nowrap tabular-nums">
                  {formatMad(order.total)}
                </td>
              </tr>
              {open === order.id && (
                <tr className="border-b border-line bg-ivory">
                  <td colSpan={COLUMNS.length}>
                    <OrderDetails order={order} />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="py-10 text-soft">
          {orders.length === 0
            ? "No orders yet. They appear here as soon as a customer checks out."
            : "No order matches. Clear the search or choose another status."}
        </p>
      )}
    </>
  );
}
