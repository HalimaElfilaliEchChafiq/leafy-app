# 7. Rendered bottles, generated scenes

Status: accepted, December 2026

## Context

There are no product photographs. The catalogue needs 69 pictures that look like one session, with exact labels. Image models do not write small text reliably and do not repeat a bottle exactly.

## Decision

- **Products:** one bottle family modelled in a Blender script. A label is drawn for every product from the catalogue and used as a texture. Same lights and camera for all.
- **Scenes:** ingredients and backgrounds come from an open-weight image model that runs locally. Prompts, seeds and the model version are in `content/images/`. No people, brands or text.
- Rendered bottles are placed into generated backgrounds for the banner.

Denoising runs on the graphics card. On the reference laptop this reduced one 2048 px picture from 155 to about 10 seconds.

## Consequences

A new oil needs one line in the catalogue and one command. The site says that product pictures are 3D renders.
