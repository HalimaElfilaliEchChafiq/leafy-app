import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { FormatId, Language, Product } from "@/core/catalog";
import type { BlendPart } from "@/core/blend";
import type { KbChunk, SectionKind } from "@/core/kb";
import type { OrderStatus } from "@/core/order";

/** Unbounded vector: the size depends on the embedding model in use. */
const vector = customType<{ data: number[]; driverData: string }>({
  dataType: () => "vector",
  toDriver: (value) => `[${value.join(",")}]`,
  fromDriver: (value) => JSON.parse(value) as number[],
});

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  position: integer("position").notNull(),
  /** Descriptive fields, validated by ProductSchema when read. */
  details: jsonb("details").$type<Omit<Product, "id" | "per_ml">>().notNull(),
  perMl: numeric("per_ml", { precision: 8, scale: 2, mode: "number" }).notNull(),
  active: boolean("active").notNull().default(true),
});

export const variants = pgTable(
  "variants",
  {
    id: serial("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    format: text("format").$type<FormatId>().notNull(),
    price: integer("price").notNull(),
    stock: integer("stock").notNull(),
  },
  (t) => [uniqueIndex("variants_product_format").on(t.productId, t.format)],
);

export const kbSections = pgTable(
  "kb_sections",
  {
    id: serial("id").primaryKey(),
    lang: text("lang").$type<Language>().notNull(),
    kind: text("kind").$type<SectionKind>().notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("kb_sections_key").on(t.lang, t.kind, t.slug)],
);

export const kbChunks = pgTable(
  "kb_chunks",
  {
    id: serial("id").primaryKey(),
    sectionId: integer("section_id")
      .notNull()
      .references(() => kbSections.id, { onDelete: "cascade" }),
    part: text("part").$type<KbChunk["part"]>().notNull(),
    heading: text("heading").notNull(),
    content: text("content").notNull(),
    /** Folded text: no accents, unified Arabic letters. Used by keyword search. */
    folded: text("folded").notNull(),
    embedding: vector("embedding"),
    embeddingModel: text("embedding_model"),
  },
  (t) => [
    index("kb_chunks_section").on(t.sectionId),
    index("kb_chunks_folded").using("gin", sql`to_tsvector('simple', ${t.folded})`),
  ],
);

export type StoredLine = {
  productId?: string;
  blend?: { name: string; parts: BlendPart[] };
  title: string;
  format: string;
  quantity: number;
  unitPrice: number;
  details?: string;
  /** What was taken from stock, in live mode. Given back when the order is cancelled. */
  taken?: { productId: string; format: FormatId };
};

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    number: text("number").notNull().unique(),
    /** Random reference used in the customer's confirmation link. */
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    customerName: text("customer_name").notNull(),
    city: text("city").notNull(),
    /** Collected in live mode only. */
    phone: text("phone"),
    address: text("address"),
    note: text("note"),
    status: text("status").$type<OrderStatus>().notNull().default("new"),
    lines: jsonb("lines").$type<StoredLine[]>().notNull(),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull(),
    total: integer("total").notNull(),
    /** Seeded rows. A demo reset deletes these and nothing else. */
    demo: boolean("demo").notNull().default(false),
  },
  (t) => [index("orders_created").on(t.createdAt)],
);

export const advisorEvents = pgTable("advisor_events", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  /** Measurements only. Customer messages are never stored. */
  lang: text("lang").$type<Language>().notNull(),
  mode: text("mode").notNull(),
  situations: jsonb("situations").$type<string[]>().notNull(),
  removed: jsonb("removed").$type<string[]>().notNull(),
  recommended: jsonb("recommended").$type<string[]>().notNull(),
  timings: jsonb("timings").$type<Record<string, number>>().notNull(),
});

export const advisorCache = pgTable("advisor_cache", {
  key: text("key").primaryKey(),
  answer: jsonb("answer").$type<unknown>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
