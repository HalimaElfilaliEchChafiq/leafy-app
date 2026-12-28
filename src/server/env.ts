import { z } from "zod";

const optional = z
  .string()
  .trim()
  .transform((v) => v || undefined)
  .optional();

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1).default("postgres://leafy:leafy@localhost:5455/leafy"),
  STORE_MODE: z.enum(["demo", "live"]).default("demo"),
  STORE_WHATSAPP_NUMBER: optional,
  SITE_URL: z.string().url().default("http://localhost:3400"),
  ADMIN_PASSWORD: optional,
  SESSION_SECRET: optional,
  /** How many proxies in front of the store add the visitor's address to X-Forwarded-For. */
  TRUSTED_PROXIES: z.coerce.number().int().min(1).default(1),
  LLM_PROVIDER: z.enum(["ollama", "openai", "none"]).default("none"),
  LLM_BASE_URL: z.string().default("http://localhost:11434"),
  LLM_MODEL: z.string().default("gemma4:e4b"),
  LLM_API_KEY: optional,
  EMBEDDING_BASE_URL: optional,
  EMBEDDING_MODEL: z.string().default("embeddinggemma:300m"),
});
export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;
export function env(): Env {
  cached ??= EnvSchema.parse(process.env);
  return cached;
}
