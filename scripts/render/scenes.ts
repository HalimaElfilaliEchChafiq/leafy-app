/**
 * Generates the lifestyle pictures with a local open-weight model.
 * Usage: tsx scripts/render/scenes.ts <flux2|z-image> <out folder> [ids]
 * SD_CLI is the path of stable-diffusion.cpp, SD_MODELS the folder with the weights.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

const PromptsSchema = z.object({
  style: z.string(),
  prompts: z.array(
    z.object({
      id: z.string(),
      size: z.tuple([z.number(), z.number()]),
      seed: z.number(),
      text: z.string(),
    }),
  ),
});
const MODELS = {
  flux2: { diffusion: "flux-2-klein-4b-Q8_0.gguf", vae: "flux2-vae.safetensors", steps: 4 },
  "z-image": { diffusion: "z_image_turbo-Q6_K.gguf", vae: "ae.safetensors", steps: 8 },
} as const;

const [name = "flux2", out = "renders/scenes", only = ""] = process.argv.slice(2);
const { SD_CLI, SD_MODELS } = process.env;
if (!SD_CLI || !SD_MODELS) throw new Error("Set SD_CLI and SD_MODELS first");
const model = MODELS[name as keyof typeof MODELS];
const { style, prompts } = PromptsSchema.parse(
  JSON.parse(readFileSync("content/images/prompts.json", "utf8")),
);
const wanted = only.split(",").filter(Boolean);

mkdirSync(out, { recursive: true });
const timings: Record<string, number> = {};
for (const { id, size, seed, text } of prompts) {
  const file = join(out, `${id}.png`);
  if (wanted.length ? !wanted.includes(id) : existsSync(file)) continue;
  const started = performance.now();
  const { status, stderr } = spawnSync(
    SD_CLI,
    [
      ["--diffusion-model", join(SD_MODELS, model.diffusion)],
      ["--vae", join(SD_MODELS, model.vae)],
      ["--llm", join(SD_MODELS, "Qwen3-4B-Q4_K_M.gguf")],
      ["--prompt", `${text}, ${style}`],
      ["--cfg-scale", "1", "--steps", String(model.steps), "--seed", String(seed)],
      ["--width", String(size[0]), "--height", String(size[1])],
      ["--offload-to-cpu", "--diffusion-fa", "--vae-tiling", "--output", file],
    ].flat(),
    { encoding: "utf8" },
  );
  if (status !== 0) throw new Error(`${id} failed: ${stderr.slice(-600)}`);
  timings[id] = Math.round((performance.now() - started) / 100) / 10;
  console.info(id, timings[id], "s");
}
writeFileSync(
  join(out, "timings.json"),
  JSON.stringify({ model: name, seconds: timings }, null, 1),
);
