"use server";

import { redirect } from "next/navigation";
import { CartSchema } from "@/core/cart";
import { createOrder, customerErrors, CustomerSchema, quoteCart, type Quote } from "./checkout";
import { env } from "./env";
import { allow, clientKey } from "./rate-limit";

const ORDERS_PER_HOUR = 20;
const HOUR_MS = 3_600_000;

export async function quoteAction(cart: unknown, city?: string): Promise<Quote | null> {
  const parsed = CartSchema.safeParse(cart);
  return parsed.success
    ? quoteCart(parsed.data, typeof city === "string" ? city.slice(0, 60) : undefined)
    : null;
}

export type OrderState = { errors: Record<string, string>; message?: string };

export async function placeOrderAction(_state: OrderState, form: FormData): Promise<OrderState> {
  if (!allow(await clientKey("order"), ORDERS_PER_HOUR, HOUR_MS))
    return { errors: {}, message: "Too many orders from this connection. Please try again later." };
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  const customer = CustomerSchema.safeParse(
    Object.fromEntries(["name", "city", "note", "phone", "address"].map((n) => [n, field(n)])),
  );
  if (!customer.success)
    return {
      errors: Object.fromEntries(customer.error.issues.map((i) => [String(i.path[0]), i.message])),
    };
  const errors = customerErrors(customer.data, env().STORE_MODE === "live");
  if (Object.keys(errors).length > 0) return { errors };

  let cart: unknown;
  try {
    cart = JSON.parse(field("cart"));
  } catch {
    cart = null;
  }
  const lines = CartSchema.safeParse(cart);
  if (!lines.success || lines.data.length === 0)
    return { errors: {}, message: "Your cart is empty. Add an oil first." };
  const result = await createOrder(lines.data, customer.data);
  if ("quote" in result)
    return {
      errors: {},
      message: result.quote.problems[0]?.message ?? "Your cart is empty. Add an oil first.",
    };
  redirect(`/order/${result.token}`);
}
