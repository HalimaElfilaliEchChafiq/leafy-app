/** Turns the 2048 px renders into the web pictures that the store ships. */
import { mkdirSync, readdirSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

const [source = "renders/products", out = "public/images"] = process.argv.slice(2);
const WEB_SIZE = 1200;
const SHARE = { width: 1200, height: 630 };
const SAND = "#ece5d3";
const PARALLEL = 4;

async function convert(file: string) {
  const { name } = parse(file);
  const [id, format] = name.split(".") as [string, string];
  const picture = sharp(join(source, file));
  await picture
    .clone()
    .resize(WEB_SIZE)
    .webp({ quality: 82, alphaQuality: 90, effort: 5 })
    .toFile(join(out, "products", `${name}.webp`));
  // Link previews do not support transparency.
  if (format === "pipette-30" || format === "jar-30" || format === "dropper-10") {
    const bottle = await picture.clone().resize(SHARE.height).png().toBuffer();
    await sharp({ create: { ...SHARE, channels: 3, background: SAND } })
      .composite([{ input: bottle, gravity: "centre" }])
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(join(out, "share", `${id}.jpg`));
  }
}

async function main() {
  for (const folder of ["products", "share"]) mkdirSync(join(out, folder), { recursive: true });
  const files = readdirSync(source).filter((f) => f.endsWith(".png"));
  for (let i = 0; i < files.length; i += PARALLEL)
    await Promise.all(files.slice(i, i + PARALLEL).map(convert));
  console.info(`${files.length} pictures in ${out}`);
}
await main();
