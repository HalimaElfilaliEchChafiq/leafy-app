# 7. Rendered bottles, generated scenes

Status: accepted, December 2026

## Context

There are no product photographs. The catalogue needs 69 pictures that look like one session, with exact labels. Image models do not write small text reliably and do not repeat a bottle exactly.

## Decision

- **Products:** one bottle family modelled in a Blender script. A label is drawn for every product from the catalogue and used as a texture. Same lights and camera for all.
- **Scenes:** ingredients and backgrounds come from an open-weight image model that runs locally. Prompts, seeds and the model version are in `content/images/`. No people, brands or text.
- Rendered bottles are placed into generated backgrounds for the banner.

Two image models drew the same ten scenes, and a reviewer who did not know which was which chose the better picture of each pair.

| Model             | Pairs won | Time per picture |
| ----------------- | --------- | ---------------- |
| Z-Image-Turbo     | 7 of 10   | 115 to 160 s     |
| FLUX.2 [klein] 4B | 3 of 10   | 148 to 248 s     |

Z-Image-Turbo is the default. FLUX.2 kept the two scenes on the site where it won: the stone of the banner and the argan kernels.

The blend builder shows a clear bottle from the same Blender scene. The page draws the oils and the label over it, so the preview follows the sliders without a new render.

Denoising runs on the graphics card. On the reference laptop this reduced one 2048 px picture from 155 to about 10 seconds.

## Consequences

A new oil needs one line in the catalogue and one command. The site says that product pictures are 3D renders.
