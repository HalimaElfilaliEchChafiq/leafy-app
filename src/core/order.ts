import { formatMad } from "./pricing";

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** An order moves forward one step at a time, and can be cancelled until it ships. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  new: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
export const nextStatuses = (status: OrderStatus): OrderStatus[] => NEXT[status];
export const canMove = (from: OrderStatus, to: OrderStatus): boolean => NEXT[from].includes(to);

export type OrderLine = {
  title: string;
  format: string;
  quantity: number;
  unitPrice: number;
  details?: string;
};
export type OrderSummary = {
  number: string;
  customerName: string;
  city: string;
  lines: OrderLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

export function whatsappMessage(order: OrderSummary): string {
  const lines = order.lines.map((l) => {
    const details = l.details ? ` (${l.details})` : "";
    return `${l.quantity} x ${l.title}, ${l.format}${details}: ${formatMad(l.quantity * l.unitPrice)}`;
  });
  return [
    `Hello LEAFY, I would like to confirm order ${order.number}.`,
    "",
    ...lines,
    "",
    `Subtotal: ${formatMad(order.subtotal)}`,
    `Delivery to ${order.city}: ${order.deliveryFee === 0 ? "free" : formatMad(order.deliveryFee)}`,
    `Total, cash on delivery: ${formatMad(order.total)}`,
    "",
    `Name: ${order.customerName}`,
  ].join("\n");
}

/** wa.me accepts digits only. Without a number, WhatsApp asks who to send it to. */
export function whatsappLink(number: string | undefined, message: string): string {
  const digits = (number ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
