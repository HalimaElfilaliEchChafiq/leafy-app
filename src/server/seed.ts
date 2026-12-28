import { randomBytes } from "node:crypto";
import { count, eq, notExists } from "drizzle-orm";
import { displayName } from "@/core/catalog";
import { priceBlend, type BlendPart } from "@/core/blend";
import type { OrderStatus } from "@/core/order";
import { deliveryFee, productPrice } from "@/core/pricing";
import { db } from "@/db/client";
import { kbChunks, kbSections, orders, products, variants, type StoredLine } from "@/db/schema";
import { loadCatalogFile, loadKbFiles, loadPolicies } from "./content";
import { env } from "./env";
import { indexSections, replaceKnowledge } from "./knowledge";

const START_STOCK = {
  "classic-30": 24,
  "pipette-30": 18,
  "classic-50": 12,
  "jar-30": 20,
  "dropper-10": 30,
} as const;

/** Sample stock differs from oil to oil, and a few oils start low. */
const STOCK_STEP = 4;
const STOCK_SPREAD = 11;

/** Fills an empty database. Existing prices, stock and texts are left alone. */
export async function seedStore(): Promise<string> {
  const catalog = loadCatalogFile();
  const existing = await db().select({ id: products.id }).from(products);
  if (existing.length === 0) {
    await db().transaction(async (tx) => {
      await tx.insert(products).values(
        catalog.products.map(({ id, per_ml, ...details }, position) => ({
          id,
          position,
          details,
          perMl: per_ml,
        })),
      );
      await tx.insert(variants).values(
        catalog.products.flatMap((p, position) =>
          p.formats.map((format) => ({
            productId: p.id,
            format,
            price: productPrice(catalog, p, format),
            stock: START_STOCK[format] - ((position * STOCK_STEP) % STOCK_SPREAD),
          })),
        ),
      );
    });
  }
  const sections = await db().select().from(kbSections);
  if (sections.length > 0) {
    const waiting = await db()
      .select()
      .from(kbSections)
      .where(notExists(db().select().from(kbChunks).where(eq(kbChunks.sectionId, kbSections.id))));
    if (waiting.length > 0) await indexSections(waiting);
    return `${existing.length} products and ${sections.length} guide sections already present`;
  }
  const { chunks, embedded } = await replaceKnowledge(loadKbFiles());
  return `${catalog.products.length} products, ${chunks} passages, embeddings ${embedded ? "on" : "off"}`;
}

export async function reindexAll() {
  return indexSections(await db().select().from(kbSections));
}

type DemoOrder = {
  daysAgo: number;
  hour: number;
  name: string;
  city: string;
  status: OrderStatus;
  items: [string, number][];
  blend?: { name: string; parts: BlendPart[] };
  note?: string;
};

/** Fictional customers: first names only, no phone number and no address. */
const DEMO_ORDERS: DemoOrder[] = [
  {
    daysAgo: 0,
    hour: 9,
    name: "Imane",
    city: "Fès",
    status: "new",
    items: [
      ["argan:classic-50", 1],
      ["rose:pipette-30", 1],
    ],
  },
  {
    daysAgo: 0,
    hour: 8,
    name: "Yassine",
    city: "Rabat",
    status: "new",
    items: [["black-seed:classic-50", 2]],
  },
  {
    daysAgo: 1,
    hour: 19,
    name: "Khadija",
    city: "Meknès",
    status: "confirmed",
    items: [["prickly-pear-seed:pipette-30", 1]],
  },
  {
    daysAgo: 1,
    hour: 14,
    name: "Omar",
    city: "Casablanca",
    status: "confirmed",
    items: [
      ["argan:pipette-30", 1],
      ["castor:classic-30", 1],
    ],
    note: "Gift wrapping, please",
  },
  {
    daysAgo: 1,
    hour: 10,
    name: "Sara",
    city: "Fès",
    status: "preparing",
    items: [],
    blend: {
      name: "Evening Calm",
      parts: [
        { productId: "sweet-almond", ml: 20 },
        { productId: "jojoba", ml: 30 },
      ],
    },
  },
  {
    daysAgo: 2,
    hour: 17,
    name: "Nadia",
    city: "Tangier",
    status: "preparing",
    items: [
      ["shea-butter:jar-30", 2],
      ["coconut:jar-30", 1],
    ],
  },
  {
    daysAgo: 2,
    hour: 11,
    name: "Hamza",
    city: "Marrakech",
    status: "shipped",
    items: [
      ["grapeseed:classic-50", 1],
      ["argan:classic-30", 1],
    ],
  },
  {
    daysAgo: 3,
    hour: 20,
    name: "Laila",
    city: "Meknès",
    status: "shipped",
    items: [["apricot-kernel:classic-50", 1]],
  },
  {
    daysAgo: 3,
    hour: 12,
    name: "Mehdi",
    city: "Agadir",
    status: "shipped",
    items: [
      ["tea-tree:dropper-10", 1],
      ["jojoba:classic-50", 1],
    ],
  },
  {
    daysAgo: 4,
    hour: 16,
    name: "Zineb",
    city: "Fès",
    status: "delivered",
    items: [
      ["rosemary:dropper-10", 1],
      ["sesame:classic-50", 1],
    ],
  },
  {
    daysAgo: 5,
    hour: 13,
    name: "Amine",
    city: "Oujda",
    status: "delivered",
    items: [["argan:classic-30", 2]],
  },
  {
    daysAgo: 6,
    hour: 18,
    name: "Houda",
    city: "Casablanca",
    status: "delivered",
    items: [
      ["prickly-pear-seed:classic-30", 1],
      ["rose:classic-30", 1],
    ],
  },
  {
    daysAgo: 7,
    hour: 9,
    name: "Karim",
    city: "Salé",
    status: "cancelled",
    items: [["flaxseed:classic-50", 1]],
  },
  {
    daysAgo: 8,
    hour: 15,
    name: "Meryem",
    city: "Fès",
    status: "delivered",
    items: [],
    blend: {
      name: "Shine",
      parts: [
        { productId: "argan", ml: 20 },
        { productId: "grapeseed", ml: 10 },
      ],
    },
  },
  {
    daysAgo: 9,
    hour: 21,
    name: "Salma",
    city: "Meknès",
    status: "delivered",
    items: [["sweet-almond:classic-50", 1]],
  },
  {
    daysAgo: 10,
    hour: 10,
    name: "Rachid",
    city: "Kénitra",
    status: "delivered",
    items: [
      ["sage:dropper-10", 1],
      ["sunflower:classic-50", 1],
    ],
  },
  {
    daysAgo: 12,
    hour: 12,
    name: "Fatima",
    city: "Meknès",
    status: "delivered",
    items: [["tiger-nut:classic-50", 1]],
  },
  {
    daysAgo: 13,
    hour: 17,
    name: "Anas",
    city: "Tétouan",
    status: "delivered",
    items: [["castor:classic-50", 2]],
  },
  {
    daysAgo: 15,
    hour: 11,
    name: "Ghita",
    city: "Rabat",
    status: "delivered",
    items: [
      ["chamomile:pipette-30", 1],
      ["rose:pipette-30", 1],
    ],
  },
  {
    daysAgo: 16,
    hour: 19,
    name: "Samir",
    city: "Fès",
    status: "delivered",
    items: [["pumpkin-seed:classic-30", 1]],
  },
  {
    daysAgo: 18,
    hour: 14,
    name: "Hind",
    city: "Marrakech",
    status: "delivered",
    items: [
      ["shea-butter:jar-30", 1],
      ["argan:classic-50", 1],
    ],
  },
  {
    daysAgo: 20,
    hour: 10,
    name: "Youssef",
    city: "Meknès",
    status: "delivered",
    items: [["black-seed:classic-30", 1]],
  },
  {
    daysAgo: 22,
    hour: 16,
    name: "Asmae",
    city: "Casablanca",
    status: "delivered",
    items: [["algae:classic-50", 2]],
  },
  {
    daysAgo: 25,
    hour: 13,
    name: "Soukaina",
    city: "Fès",
    status: "delivered",
    items: [
      ["frankincense:classic-30", 1],
      ["apricot-kernel:classic-30", 1],
    ],
  },
  {
    daysAgo: 27,
    hour: 9,
    name: "Bilal",
    city: "Agadir",
    status: "delivered",
    items: [
      ["fenugreek:classic-50", 1],
      ["coconut:jar-30", 2],
    ],
  },
];
const DAY_MS = 86_400_000;
const FIRST_DEMO_NUMBER = 1001;

/** Adds the sample orders once: never to a live store, and never among other orders. */
export async function seedDemoOrders(): Promise<string> {
  if (env().STORE_MODE === "live") return "skipped, this store is live";
  const [present] = await db().select({ value: count() }).from(orders);
  if (present!.value > 0) return `skipped, ${present!.value} orders already present`;
  return `${await resetDemoOrders()} sample orders`;
}

/** Replaces the seeded orders. Orders placed by anyone else are never touched. */
export async function resetDemoOrders(now = new Date()): Promise<number> {
  if (env().STORE_MODE === "live") throw new Error("A live store has no sample orders");
  const catalog = loadCatalogFile();
  const policies = loadPolicies();
  const rows = [...DEMO_ORDERS].reverse().map((order, index) => {
    const lines: StoredLine[] = order.items.map(([key, quantity]) => {
      const [productId, format] = key.split(":") as [string, keyof typeof START_STOCK];
      const product = catalog.products.find((p) => p.id === productId)!;
      return {
        productId,
        title: displayName(product),
        format: catalog.formats[format].label,
        quantity,
        unitPrice: productPrice(catalog, product, format),
      };
    });
    if (order.blend) {
      const total = order.blend.parts.reduce((sum, p) => sum + p.ml, 0);
      const format = total === 50 ? "classic-50" : "classic-30";
      lines.push({
        blend: order.blend,
        title: `Blend: ${order.blend.name}`,
        format: catalog.formats[format].label,
        quantity: 1,
        unitPrice: priceBlend(catalog, order.blend.parts, format),
        details: order.blend.parts
          .map(
            (p) => `${displayName(catalog.products.find((x) => x.id === p.productId)!)} ${p.ml} ml`,
          )
          .join(", "),
      });
    }
    const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
    const fee = deliveryFee(policies, order.city, subtotal);
    const createdAt = new Date(now.getTime() - order.daysAgo * DAY_MS);
    createdAt.setHours(order.hour, (index * 7) % 60, 0, 0);
    return {
      number: `L-${FIRST_DEMO_NUMBER + index}`,
      token: randomBytes(16).toString("hex"),
      createdAt: createdAt > now ? now : createdAt,
      customerName: order.name,
      city: order.city,
      note: order.note ?? null,
      status: order.status,
      lines,
      subtotal,
      deliveryFee: fee,
      total: subtotal + fee,
      demo: true,
    };
  });
  await db().transaction(async (tx) => {
    await tx.delete(orders).where(eq(orders.demo, true));
    await tx.insert(orders).values(rows);
  });
  return rows.length;
}
