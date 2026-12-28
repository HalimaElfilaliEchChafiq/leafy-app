"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { FORMAT_IDS } from "@/core/catalog";
import { canMove, ORDER_STATUSES } from "@/core/order";
import { db } from "@/db/client";
import { kbSections, orders } from "@/db/schema";
import { endSession, passwordMatches, requireAdmin, startSession } from "./auth";
import { saveSection } from "./knowledge";
import { allow, clientKey } from "./rate-limit";
import { updateVariant } from "./store";

export type FormState = { ok?: string; error?: string };

const LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_MS = 600_000;
const MAX_PRICE = 5000;
const MAX_STOCK = 9999;
const MAX_BODY = 20_000;

export async function loginAction(_state: FormState, form: FormData): Promise<FormState> {
  if (!allow(await clientKey("login"), LOGIN_ATTEMPTS, LOGIN_WINDOW_MS))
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
  if (!order || !canMove(order.status, status))
    return { error: "The order has changed. Reload the page." };
  await db().update(orders).set({ status }).where(eq(orders.id, id));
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
});

export async function saveVariantAction(_state: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = VariantSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const { productId, format, price, stock } = parsed.data;
  if (!(await updateVariant(productId, format, { price, stock })))
    return { error: "This product no longer exists." };
  revalidatePath("/", "layout");
  return { ok: "Saved" };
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
  if (section.kind === "card" && !/^### /m.test(text))
    return {
      error: "Keep the headings that start with ###. The advisor reads the precautions from them.",
    };
  const { chunks, embedded } = await saveSection(id, text);
  revalidatePath("/", "layout");
  return {
    ok: `Saved. ${chunks} passages indexed${embedded ? "" : ", keyword search only"}. The advisor uses the new text now.`,
  };
}
