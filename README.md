# 点绘群岛

[English](README.en.md) · [源码](https://github.com/holynova/painted-cloud)

[打开作品](https://tools.xiaosang.cc/painted-cloud/) · v2.0.0

<img src="assets/qr.png" width="128" alt="QR / 点绘群岛">

![神奈川冲浪里的点云场景](assets/screenshot.png)

默认点云从五幅画的数字图像取色。拖动查看浮雕深度，双击复位。切换「原画」可平移、缩放和全屏细看。「岛屿」保留第一版的程序化场景。

网页使用宽 2,990 至 3,840 像素的 WebP，先显示 1,440 像素预览。深度由 Depth Anything V2 Small 离线估算，侧视角为艺术推断。下方链接可查阅原始图像。

## 图源

- [神奈川冲浪里 · The Great Wave, JP1847](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg)
- [星夜 · The Starry Night](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg)
- [大碗岛的星期天下午 · A Sunday on La Grande Jatte](https://commons.wikimedia.org/wiki/File:A_Sunday_on_La_Grande_Jatte,_Georges_Seurat,_1884.png)
- [翁弗勒尔灯塔 · The Lighthouse at Honfleur](https://www.nga.gov/artworks/61383-lighthouse-honfleur) · [IIIF](https://api.nga.gov/iiif/68979753-2414-4f87-9111-8f7566d54077/full/!4000,4000/0/default.jpg)
- [罗讷河上的星夜 · Starry Night Over the Rhône](https://commons.wikimedia.org/wiki/File:Starry_Night_Over_the_Rhone.jpg)

## 实现原理

[Simon Lee 的点云打印演示](https://x.com/simonxxoo/status/2137832156403818792) 的独立交互习作。参考视频可见天空、建筑和地面有独立视差，换景时点群卷起成云，沿水平方向移动并落下。以下是本版的实现，未取得原工程或原模型。

- scenes.js 用固定种子的采样器构造五座微缩景观。每点记录三维位置与 RGB。新增的《神奈川冲浪里》按浪壁弧线采样，叠加浪花、船身和雪山，用红日与金色云线重新构图。灯塔参考[美国国家美术馆馆藏](https://www.nga.gov/artworks/61383-lighthouse-honfleur)。
- main.js 通过 Three.js 将交错数组传给 GPU。切换先用 1.4 秒把点卷到云团中，在云团状态替换几何体，再按横坐标、高度和随机数错开每个点的出发时间。纵向用时间平方模拟加速下落，横向插值并摆动。只显示部分飞行中的点以留出空隙。此处是视觉插值，没有流体求解。
- 音效由 Web Audio 的带通噪声与短脉冲合成，和收束、落点共用动画时间。默认静音，未使用原片音轨。
- 拖动旋转，双指或滚轮缩放，左右方向键切换。回转箭头单次重印，播放键在静止时启动轮播，打印时可暂停和继续，空格与播放键相同。首次打开显示成品。
- 运行 pnpm install 和 pnpm run dev，生产构建用 pnpm run build。需要 WebGL 2。
