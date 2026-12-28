/**
 * Places the rendered bottles in the generated scenes and writes the web pictures.
 * Usage: tsx scripts/render/compose.ts [scenes folder] [products folder] [out folder]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";

const [scenes = "renders/scenes", products = "renders/products", out = "public/images/scenes"] =
  process.argv.slice(2);
const QUALITY = 80;

/** A warm wall that meets a stone-coloured floor without a line. */
const STUDIO = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
  <defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb592"/>
  <stop offset=".62" stop-color="#e3d3b6"/><stop offset=".74" stop-color="#efe5d0"/><stop offset="1" stop-color="#e2d5bb"/></linearGradient>
  <radialGradient id="light" cx=".25" cy=".2" r=".9"><stop offset="0" stop-color="#fff6e0" stop-opacity=".75"/>
  <stop offset="1" stop-color="#fff6e0" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="800" fill="url(#wall)"/><rect width="1200" height="800" fill="url(#light)"/></svg>`);

/** Position of a bottle, as shares of the scene: its centre, the line it stands on, its height. */
type Placed = { file: string; x: number; base: number; height: number };

async function bottle(scene: { width: number; height: number }, placed: Placed) {
  // The solid part of the render, without its own soft ground shadow.
  const { data, info } = await sharp(join(products, `${placed.file}.png`))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let [left, top, right, bottom] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y += 1)
    for (let x = 0; x < info.width; x += 1) {
      const at = (y * info.width + x) * 4;
      if (data[at + 3]! < 252) {
        data[at + 3] = data[at + 3]! < 235 ? 0 : data[at + 3]!;
        if (data[at + 3] === 0) continue;
      }
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  const height = Math.round(scene.height * placed.height);
  const cut = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize({ height })
    .png()
    .toBuffer({ resolveWithObject: true });
  const width = cut.info.width;
  const x = Math.round(scene.width * placed.x - width / 2);
  const base = Math.round(scene.height * placed.base);
  // Light comes from the left: a tight contact shadow and a longer one to the right.
  const shadow = Buffer.from(`<svg width="${scene.width}" height="${scene.height}">
    <defs><filter id="near"><feGaussianBlur stdDeviation="${width * 0.03}"/></filter>
    <filter id="far" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="${width * 0.1}"/></filter></defs>
    <ellipse cx="${x + width * 0.95}" cy="${base - height * 0.012}" rx="${width * 0.8}" ry="${height * 0.03}" fill="#2a1607" opacity=".42" filter="url(#far)"/>
    <ellipse cx="${x + width * 0.52}" cy="${base - height * 0.012}" rx="${width * 0.47}" ry="${height * 0.018}" fill="#1a0d04" opacity=".75" filter="url(#near)"/></svg>`);
  return [
    { input: shadow, left: 0, top: 0 },
    { input: cut.data, left: x, top: base - height },
  ] satisfies OverlayOptions[];
}

async function compose(scene: string | Buffer, placed: Placed[]) {
  const image = sharp(typeof scene === "string" ? join(scenes, `${scene}.png`) : scene);
  const { width, height } = await image.metadata();
  const layers = await Promise.all(placed.map((p) => bottle({ width, height }, p)));
  return sharp(await image.composite(layers.flat()).png().toBuffer());
}

/** Outline of the clear bottle in its 1600 px render, and the pool of shadow it stands in. */
const CLEAR_BOTTLE =
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600">
  <defs><filter id="soft" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="50"/></filter></defs>
  <ellipse cx="815" cy="1400" rx="415" ry="90" fill-opacity=".92" filter="url(#soft)"/>
  <path d="M658 238 654 246V458L668 468 671 480 661 500 647 520 628 540 608 560 589 580 572 600 559 620 550 640 543 660 539 680 536 720V1240L538 1340 541 1360 548 1380 562 1400 590 1420 649 1440 710 1448H896L959 1440 1016 1420 1038 1400 1052 1380 1059 1360 1062 1340 1063 1240V780L1061 680 1057 660 1050 640 1041 620 1028 600 1011 580 991 560 972 540 953 520 939 500 929 480 932 468 946 458V246L942 238Z"/></svg>`);

/** The empty bottle of the blend builder: the page draws the oils and the label over it. */
async function clearBottle(to: string) {
  const cut = await sharp(join(products, "blend.classic-50.png"))
    .ensureAlpha()
    .composite([{ input: CLEAR_BOTTLE, blend: "dest-in" }])
    .png()
    .toBuffer();
  await sharp(cut)
    .extract({ left: 200, top: 220, width: 1200, height: 1380 })
    .resize(900)
    .webp({ quality: 82, effort: 6 })
    .toFile(to);
}

async function main() {
  mkdirSync(out, { recursive: true });
  const web = (name: string) => join(out, `${name}.webp`);
  const hero = await compose("stone", [
    { file: "prickly-pear-seed.classic-30", x: 0.77, base: 0.835, height: 0.41 },
    { file: "argan.pipette-30", x: 0.65, base: 0.86, height: 0.53 },
  ]);
  await hero.clone().webp({ quality: QUALITY }).toFile(web("hero"));
  await hero
    .clone()
    .resize(1200, 630, { fit: "cover", position: "right bottom" })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(join(out, "share.jpg"));
  // The five formats, at their real sizes next to each other.
  const formats = await compose(STUDIO, [
    { file: "argan.classic-50", x: 0.4, base: 0.76, height: 0.56 },
    { file: "sweet-almond.pipette-30", x: 0.595, base: 0.77, height: 0.57 },
    { file: "prickly-pear-seed.classic-30", x: 0.215, base: 0.8, height: 0.44 },
    { file: "tea-tree.dropper-10", x: 0.755, base: 0.8, height: 0.32 },
    { file: "coconut.jar-30", x: 0.5, base: 0.88, height: 0.2 },
  ]);
  await formats.webp({ quality: QUALITY }).toFile(web("formats"));
  for (const name of ["kernels", "press", "zellige", "almond", "black-seed", "rose"])
    await sharp(join(scenes, `${name}.png`))
      .webp({ quality: QUALITY })
      .toFile(web(name));
  await clearBottle(web("blend-bottle"));
  console.info(`Scenes in ${out}`);
}
await main();
