import { z } from "./zod";
import { BLEND_FORMATS, MAX_OILS } from "./blend";
import { FORMAT_IDS } from "./catalog";

export const MAX_QUANTITY = 10;
export const MAX_LINES = 30;
export const BLEND_NAME_LENGTH = 22;

const Quantity = z.number().int().min(1).max(MAX_QUANTITY);

export const ProductLineSchema = z.object({
  kind: z.literal("product"),
  productId: z.string().max(60),
  format: z.enum(FORMAT_IDS),
  quantity: Quantity,
});
export const BlendLineSchema = z.object({
  kind: z.literal("blend"),
  name: z.string().trim().min(1).max(BLEND_NAME_LENGTH),
  format: z.enum(BLEND_FORMATS),
  parts: z.array(z.object({ productId: z.string().max(60), ml: z.number() })).max(MAX_OILS),
  quantity: Quantity,
});
export const CartSchema = z
  .array(z.discriminatedUnion("kind", [ProductLineSchema, BlendLineSchema]))
  .max(MAX_LINES);
export type CartLine = z.infer<typeof CartSchema>[number];

export const lineKey = (line: CartLine): string =>
  line.kind === "product"
    ? `${line.productId}:${line.format}`
    : `${line.name}:${line.format}:${JSON.stringify(line.parts)}`;

/** Adding the same item twice raises its quantity, up to the limit. */
export function addLine(cart: CartLine[], line: CartLine): CartLine[] {
  const key = lineKey(line);
  if (!cart.some((l) => lineKey(l) === key)) return [...cart, line].slice(-MAX_LINES);
  return cart.map((l) =>
    lineKey(l) === key ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + line.quantity) } : l,
  );
}

/** A quantity of zero removes the line. */
export function setLineQuantity(cart: CartLine[], key: string, quantity: number): CartLine[] {
  if (quantity < 1) return cart.filter((l) => lineKey(l) !== key);
  return cart.map((l) =>
    lineKey(l) === key ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l,
  );
}
