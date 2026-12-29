# Painted Isles

[简体中文](README.md) · [Source](https://github.com/holynova/painted-cloud)

[Live Demo](https://tools.xiaosang.cc/painted-cloud/) · v1.0.0

<img src="assets/qr.png" width="128" alt="QR / Painted Isles">

![The Great Wave in three dimensions](assets/screenshot.png)

Explore five miniature landscapes inspired by Hokusai, Van Gogh and Seurat. Drag to orbit, scroll or pinch to zoom, and enable sound for the falling grains. Replay prints the current island once. Play starts the slideshow. The arrow keys switch islands and Space pauses or resumes playback.

## How the islands form

This independent interpretation of [Simon Lee’s demonstration](https://x.com/simonxxoo/status/2137832156403818792) uses procedural geometry. Each seeded sampler creates positions and colors for a painting. A Three.js vertex shader gathers the points into clouds and releases them with staggered delays. Web Audio synthesizes the sound from filtered noise. No video, original audio or third-party models are bundled.

## Local development

Use pnpm install followed by pnpm run dev in a WebGL 2 browser. The command pnpm run build creates the static distribution for the painted-cloud subdirectory.
