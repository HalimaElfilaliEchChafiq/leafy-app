"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { FORMAT_IDS } from "@/core/catalog";
import { cardProblems, parseCard } from "@/core/kb";
import { situationsRuledOut } from "@/core/safety";
import { canMove, ORDER_STATUSES } from "@/core/order";
import { db } from "@/db/client";
import { kbSections, orders, variants } from "@/db/schema";
import { endSession, passwordMatches, requireAdmin, startSession } from "./auth";
import { saveSection } from "./knowledge";
import { allow, clientKey } from "./rate-limit";
import { setOnSale, updateVariant } from "./store";

export type FormState = { ok?: string; error?: string };

const LOGIN_ATTEMPTS = 8;
/** For all addresses together, because an address can be made up. */
const LOGIN_ATTEMPTS_IN_TOTAL = 60;
const LOGIN_WINDOW_MS = 600_000;
const MAX_PRICE = 5000;
const MAX_STOCK = 9999;
const MAX_BODY = 20_000;

export async function loginAction(_state: FormState, form: FormData): Promise<FormState> {
  if (
    !allow(await clientKey("login"), LOGIN_ATTEMPTS, LOGIN_WINDOW_MS) ||
    !allow("login", LOGIN_ATTEMPTS_IN_TOTAL, LOGIN_WINDOW_MS)
  )
    return { error: "Too many attempts. Wait ten minutes, then try again." };
  const password = form.get("password");
  if (typeof password !== "string" || !passwordMatches(password))
    return { error: "This password is not correct." };
  await startSession();
  redirect("/admin/orders");
}

export async function logoutAction() {
  await requireAdmin();
  await endSession();
  redirect("/admin/login");
}

const MoveSchema = z.object({ id: z.coerce.number().int(), status: z.enum(ORDER_STATUSES) });

export async function moveOrderAction(_state: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const move = MoveSchema.safeParse(Object.fromEntries(form));
  if (!move.success) return { error: "This change is not possible." };
  const { id, status } = move.data;
  const [order] = await db().select().from(orders).where(eq(orders.id, id));
  const changed = { error: "The order has changed. Reload the page." };
  if (!order || !canMove(order.status, status)) return changed;
  const moved = await db().transaction(async (tx) => {
    // Only from the status that was checked: two tabs cannot both succeed.
    const rows = await tx
      .update(orders)
      .set({ status })
      .where(and(eq(orders.id, id), eq(orders.status, order.status)))
      .returning({ id: orders.id });
    if (rows.length === 0) return false;
    if (status === "cancelled")
      for (const { taken, quantity } of order.lines)
        if (taken)
          await tx
            .update(variants)
            .set({ stock: sql`${variants.stock} + ${quantity}` })
            .where(and(eq(variants.productId, taken.productId), eq(variants.format, taken.format)));
    return true;
  });
  if (!moved) return changed;
  revalidatePath("/admin/orders");
  return { ok: `${order.number} is now ${status}.` };
}

const VariantSchema = z.object({
  productId: z.string().max(60),
  format: z.enum(FORMAT_IDS),
  price: z.coerce
    .number()
    .int("Use whole dirhams.")
    .min(1, "The price must be at least 1 MAD.")
    .max(MAX_PRICE),
  stock: z.coerce
    .number()
    .int("Use a whole number.")
    .min(0, "Stock cannot be negative.")
    .max(MAX_STOCK),
  seenStock: z.coerce.number().int(),
});

export async function saveVariantAction(_state: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = VariantSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const { productId, format, ...change } = parsed.data;
  const result = await updateVariant(productId, format, change);
  if (result === "missing") return { error: "This product no longer exists." };
  if (result === "stock-changed")
    return { error: "The stock has changed since you opened this page. Reload it first." };
  revalidatePath("/", "layout");
  return { ok: "Saved" };
}

const OnSaleSchema = z.object({ productId: z.string().max(60), active: z.enum(["yes", "no"]) });

export async function setOnSaleAction(_state: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = OnSaleSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success || !(await setOnSale(parsed.data.productId, parsed.data.active === "yes")))
    return { error: "This product no longer exists." };
  revalidatePath("/", "layout");
  return { ok: parsed.data.active === "yes" ? "On sale" : "Taken off sale" };
}

const SectionSchema = z.object({
  id: z.coerce.number().int(),
  body: z.string().trim().min(1, "The text cannot be empty.").max(MAX_BODY),
});

export async function saveSectionAction(_state: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = SectionSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const { id, body } = parsed.data;
  const [section] = await db().select().from(kbSections).where(eq(kbSections.id, id));
  if (!section) return { error: "This section no longer exists." };
  const text = body.replace(/\r/g, "");
  let read = "";
  if (section.kind === "card") {
    const [problem] = cardProblems(text);
    if (problem) return { error: problem };
    const ruledOut = situationsRuledOut(parseCard({ ...section, body: text }));
    read = ruledOut.length
      ? ` This card rules the oil out for: ${ruledOut.map((s) => s.replace("-", " ")).join(", ")}.`
      : " No situation is ruled out by this card.";
  }
  const { chunks, embedded } = await saveSection(section, text);
  revalidatePath("/", "layout");
  return {
    ok: `Saved. ${chunks} passages indexed${embedded ? "" : ", keyword search only"}. The advisor uses the new text now.${read}`,
  };
}
