# Painted Isles

[简体中文](README.md) · [Source](https://github.com/holynova/painted-cloud)

[Live Demo](https://tools.xiaosang.cc/painted-cloud/) · v3.0.0

<img src="assets/qr.png" width="128" alt="QR / Painted Isles">

![The Great Wave in three dimensions](assets/screenshot.png)

Orbit five 3D worlds in 立体. Double-click to reset. Compare the depth relief in 浮雕 and the zoomable reproduction in 原画.

![Side view of the wave](assets/side.png)

Each scene samples a 1,440 px reproduction. Swept surfaces, revolved profiles and terrain form the objects. Hidden surfaces are interpretations. Only the relief view uses estimated depth. The original and relief views load higher-resolution WebP images.

## Image sources

- [神奈川冲浪里 · The Great Wave, JP1847](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg)
- [星夜 · The Starry Night](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg)
- [大碗岛的星期天下午 · A Sunday on La Grande Jatte](https://commons.wikimedia.org/wiki/File:A_Sunday_on_La_Grande_Jatte,_Georges_Seurat,_1884.png)
- [翁弗勒尔灯塔 · The Lighthouse at Honfleur](https://www.nga.gov/artworks/61383-lighthouse-honfleur) · [IIIF](https://api.nga.gov/iiif/68979753-2414-4f87-9111-8f7566d54077/full/!4000,4000/0/default.jpg)
- [罗讷河上的星夜 · Starry Night Over the Rhône](https://commons.wikimedia.org/wiki/File:Starry_Night_Over_the_Rhone.jpg)

## Controls

Explore five miniature landscapes inspired by Hokusai, Van Gogh and Seurat. Drag to orbit, scroll or pinch to zoom, and enable sound for the falling grains. Replay prints the current island once. Play starts the slideshow. The arrow keys switch islands and Space pauses or resumes playback.

## How the islands form

This independent interpretation of [Simon Lee’s demonstration](https://x.com/simonxxoo/status/2137832156403818792) uses procedural geometry. Each seeded sampler creates positions and colors for a painting. A Three.js vertex shader gathers the points into clouds and releases them with staggered delays. Web Audio synthesizes the sound from filtered noise. No video, original audio or third-party models are bundled.

## Local development

Use pnpm install followed by pnpm run dev in a WebGL 2 browser. The command pnpm run build creates the static distribution for the painted-cloud subdirectory.
