import { prepare, painting, sources } from "./paintings";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildWorld } from "./dioramas";
const $ = (q) => document.querySelector(q);
const works = [
  ["神奈川冲浪里", "葛饰北斋", "约 1831"],
  ["星夜", "文森特·梵高", "1889"],
  ["大碗岛的星期天下午", "乔治·修拉", "1884–1886"],
  ["翁弗勒尔灯塔", "乔治·修拉", "1886"],
  ["罗讷河上的星夜", "文森特·梵高", "1888"],
];
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
document.body.prepend(renderer.domElement);
const world = new T.Scene(),
  camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.01, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.enableDamping = true;
controls.minZoom = 0.55;
controls.maxZoom = 7;
controls.maxPolarAngle = 2.2;
const uniforms = { time: { value: 0 }, scale: { value: 1 } };
const material = new T.ShaderMaterial({
  uniforms,
  vertexShader: `
attribute vec3 pigment;
uniform float time,scale;
varying vec3 tint;
float hash(float n){return fract(sin(n)*43758.5453);}
void main(){
 vec3 p=position;
 float n=hash(dot(p,vec3(47.,23.,75.))),m=hash(p.y*13.+p.x*27.);
 float delay=.38*(p.x+3.9)+.23*p.y+.42*n;
 float t=clamp((time-delay)/1.24,0.,1.);
 float a=m*6.283+time*1.7;
 float h=hash(p.z*32.+p.y*63.)*2.-1.;
 float radius=sqrt(1.-h*h)*sqrt(n);
 float group=floor(3.*hash(p.x*19.+p.z*7.))-1.;
 vec3 puff=vec3(.83*cos(a)*radius+.85*group,3.9+.57*h-.19*abs(group)+.09*sin(a*3.),.72*sin(a)*radius+.26*group);

 puff.x+=1.16*sin(time*1.6);
 vec3 drop=mix(puff,p,vec3(smoothstep(0.,.95,t),t*t,smoothstep(0.,.95,t)));
 drop.x+=sin(t*3.14)*.26*sin(8.*t+12.*n);
 float rise=smoothstep(-1.4+n*.46,-.23+n*.22,time);
 vec3 pos=time<0.?mix(p,puff,rise):drop;
 float flying=time<0.?rise:1.-step(.9999,t);
 float size=1.-.38*flying;
 if(time>=0.&&t>0.&&t<.9999&&m>.055)size=0.;
 if(flying>.99&&hash(p.y*51.+p.x*67.)>.14&&t==0.)size=0.;
 tint=mix(pigment,vec3(.97,.9,.76),flying*.36);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 gl_PointSize=size*scale*(.67+.66*n);
 if(size==0.)gl_Position.x=4.;
}`,
  fragmentShader: `varying vec3 tint;void main(){vec2 p=gl_PointCoord-.5;if(dot(p,p)>.25)discard;gl_FragColor=vec4(tint,1.);}`,
});
let cloud,
  index = 0,
  target = 0,
  time = 6,
  paused = false,
  playing = false,
  ctx,
  on = false;
let mode = "island",
  request = 0,
  dirty = true;
const status = $("#status");
function release() {
  if (!cloud) return;
  world.remove(cloud);
  if (cloud.dispose) cloud.dispose();
  else cloud.geometry.dispose();
}
function install(i) {
  release();
  if (mode === "island") {
    const data = buildWorld(i, loaded.get(i)[0].image),
      geo = new T.BufferGeometry(),
      buf = new T.InterleavedBuffer(data, 6);
    geo.setAttribute("position", new T.InterleavedBufferAttribute(buf, 3, 0));
    geo.setAttribute("pigment", new T.InterleavedBufferAttribute(buf, 3, 3));
    cloud = new T.Points(geo, material);
    cloud.frustumCulled = false;
  } else {
    cloud = painting(i, ...loaded.get(i), uniforms, material.vertexShader);
    const current = cloud;
    current
      .hd()
      .then((w) => {
        if (w && cloud === current) {
          dirty = true;
          $("#source").textContent = "图源 ↗";
          $("#source").title = w + " px 网页版 · 查看图源";
        }
      })
      .catch(() => {
        if (current === cloud)
          $("#source").title = "高清加载失败，当前显示预览图";
      });
  }
  $("#source").href = sources[i];
  world.add(cloud);
  dirty = true;
  index = i;
  $(".num b").textContent = "0" + (i + 1);
  $("h1").textContent = works[i][0];
  $("small").textContent = works[i].slice(1).filter(Boolean).join("　·　");
  document
    .querySelectorAll("dialog .item")
    .forEach((b, j) => b.classList.toggle("active", j === i));
}
function reset() {
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  dirty = true;
  controls.target.set(0, 1.27, 0);
  controls.enableRotate = mode !== "original";
  controls.zoomToCursor = mode === "original";
  controls.enablePan = mode === "original";
  controls.mouseButtons.LEFT =
    mode === "original" ? T.MOUSE.PAN : T.MOUSE.ROTATE;
  controls.touches.ONE = mode === "original" ? T.TOUCH.PAN : T.TOUCH.ROTATE;
  controls.minAzimuthAngle = mode === "cloud" ? -0.64 : -Infinity;
  controls.maxAzimuthAngle = mode === "cloud" ? 0.64 : Infinity;
  controls.minPolarAngle = mode === "cloud" ? 1.08 : 0;
  controls.maxPolarAngle = mode === "cloud" ? 2.05 : 1.53;
  controls.autoRotate = false;
  controls.enableDamping = false;
  controls.update();
  controls.target.set(0, 1.27, 0);
  camera.position.set(...(mode === "island" ? [5.9, 9.1, 17] : [0, 1.27, 18]));
  controls.enableDamping = true;
  controls.update();
}
function resize() {
  let w = innerWidth,
    h = innerHeight,
    s =
      mode === "island"
        ? Math.max(9.65 / (w < 801 ? 0.94 : 0.83), (9.85 * w) / h)
        : Math.max(
            8 / (w < 801 ? 0.92 : 0.84),
            (8 * [0.673, 0.792, 0.672, 0.814, 0.775][index] * w) /
              (h * (h < 550 ? 0.65 : w < 801 ? 0.55 : 0.655)),
          );
  if (document.body.classList.contains("focus"))
    s = Math.max(
      8.08,
      (8.08 * [0.673, 0.792, 0.672, 0.814, 0.775][index] * w) / h,
    );
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h);
  Object.assign(camera, {
    left: -s / 2,
    right: s / 2,
    top: (s * h) / w / 2,
    bottom: (-s * h) / w / 2,
  });
  camera.setViewOffset(
    w,
    h,
    0,
    mode === "island"
      ? -h * [0.046, 0.098, 0.083, 0.034, 0.024][index]
      : document.body.classList.contains("focus")
        ? 0
        : h * (w < 801 && h > 550 ? 0.046 : 0.027),
    w,
    h,
  );
  camera.updateProjectionMatrix();
}
window.onresize = resize;
function icon(id, path, label) {
  const el = $("#" + id);
  el.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' +
    path +
    '"/></svg>' +
    (id === "list" ? "全部岛屿" : "");
  el.title = label || el.title;
  el.setAttribute("aria-label", el.title);
}
icon("list", "M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5", "全部岛屿");
icon("full", "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5");
icon("prev", "M21 12H3m7-7-7 7 7 7");
icon("next", "M3 12h18m-7-7 7 7-7 7");
icon("replay", "M4 10a8 8 0 1 1 1 7M4 4v6h6");
function buttons() {
  const active = !paused && (playing || time < 5.35);
  icon(
    "play",
    active ? "M9 5v14m6-14v14" : "M7 4l12 8-12 8z",
    active ? "暂停" : paused ? "继续" : "自动播放",
  );
  icon(
    "sound",
    on
      ? "M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4"
      : "M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5",
    on ? "关闭声音" : "开启声音",
  );
}
function noise(duration, freq, volume) {
  if (!on) return;
  const b = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    ),
    arr = b.getChannelData(0);
  for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  src.buffer = b;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.frequency.exponentialRampToValueAtTime(freq * 0.32, t + duration);
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(volume, t + duration * 0.24);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}
$("#sound").onclick = () => {
  ctx ??= new AudioContext();
  on = !on;
  if (on) {
    ctx.resume();
    noise(0.34, 2200, 0.27);
  } else ctx.suspend();
  buttons();
};
const loaded = new Map();
let loading = false;
async function ensure(i, requested = mode) {
  const id = ++request;
  loading = true;
  status.textContent = loaded.has(i) ? "" : "正在载入画作…";
  try {
    if (!loaded.has(i)) loaded.set(i, await prepare(i));
    if (id !== request) return false;
    status.textContent = "";
    return true;
  } catch (e) {
    if (id === request) {
      status.textContent = "载入失败，点击重试";
      status.onclick = () => go(i);
      playing = false;
      buttons();
    }
    return false;
  } finally {
    if (id === request) loading = false;
  }
}
async function go(i, auto = false) {
  const next = (i + 5) % 5;
  if (!(await ensure(next))) return;
  if (!cloud) {
    install(next);
    resize();
    reset();
    return;
  }

  playing = auto;
  paused = false;
  if (on) ctx.resume();
  target = (i + 5) % 5;
  time = -1.4;
  reset();
  buttons();
  noise(1.42, 1100, 0.42);
}
$("#next").onclick = () => go(target + 1);
$("#prev").onclick = () => go(target - 1);
$("#replay").onclick = () => go(index);
$("#play").onclick = () => {
  if (paused) paused = false;
  else if (time < 5.35 || playing) paused = true;
  else {
    go(index, true);
  }
  if (on) paused ? ctx.suspend() : ctx.resume();
  buttons();
};
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
const dialog = $("dialog");
$("#list").onclick = () => dialog.showModal();
$("#close").onclick = () => dialog.close();
works.forEach(([name], i) => {
  const b = document.createElement("button");
  b.className = "item";
  b.textContent = "0" + (i + 1) + "　 " + name;
  b.onclick = () => {
    dialog.close();
    go(i);
  };
  dialog.append(b);
});
window.onkeydown = (e) => {
  if (dialog.open) return;
  if (e.key === "Escape" && document.body.classList.contains("focus"))
    focusView(false);
  if (e.key === "0") reset();
  if (e.key === "ArrowRight") go(target + 1);
  if (e.key === "ArrowLeft") go(target - 1);
  if (e.code === "Space") {
    e.preventDefault();
    $("#play").click();
  }
};
async function view(next) {
  if (!(await ensure(index, next))) return;
  mode = next;
  if (on) ctx.resume();
  $("#inspect").hidden = mode !== "original";
  time = 6;
  playing = paused = false;
  target = index;
  for (const b of document.querySelectorAll("[data-view]"))
    b.setAttribute("aria-pressed", String(b.dataset.view === mode));
  $("#info").textContent =
    mode === "original" ? "拖动平移　·　滚轮缩放" : "拖动旋转　·　滚轮缩放";
  install(index);
  resize();
  reset();
  buttons();
}
document
  .querySelectorAll("[data-view]")
  .forEach((b) => (b.onclick = () => view(b.dataset.view)));
function focusView(active) {
  document.body.classList.toggle("focus", active);
  $("#inspect").textContent = active ? "退出细看 ×" : "全屏细看";
  resize();
  reset();
}
$("#inspect").onclick = () =>
  focusView(!document.body.classList.contains("focus"));
renderer.domElement.ondblclick = reset;
reset();
resize();
buttons();
view("island");
controls.addEventListener("change", () => (dirty = true));
window.addEventListener("resize", () => (dirty = true));
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.07, (now - last) / 1000);
  last = now;
  const before = time;
  if (!cloud || loading) return;
  if (!paused) time += dt;
  if (before < 5.35 && time >= 5.35) buttons();
  if (before < 0 && time >= 0) {
    if (index !== target) {
      install(target);
      resize();
    }
    noise(4.7, 3200, 0.16);
  }
  if (time > 1.2 && time < 5.2 && !paused && on && Math.random() < dt * 25)
    noise(0.032, 1600 + Math.random() * 4400, 0.16);
  if (time > 10 && !paused && playing) go(index + 1, true);
  controls.autoRotate = mode !== "original" && playing && !paused && time > 5;
  controls.autoRotateSpeed = 0.68;
  controls.update(dt);
  if (mode === "original") {
    const x = controls.target.x,
      y = controls.target.y;
    controls.target.x = T.MathUtils.clamp(x, -3.95, 3.95);
    controls.target.y = T.MathUtils.clamp(y, 1.27 - 2.62, 1.27 + 2.62);
    camera.position.x += controls.target.x - x;
    camera.position.y += controls.target.y - y;
  }
  if (
    !dirty &&
    ((time > 5.6 && uniforms.time.value > 5.5) ||
      (paused && uniforms.time.value === time))
  )
    return;
  dirty = false;
  uniforms.time.value = time;
  uniforms.scale.value =
    (0.031 * renderer.domElement.width * camera.zoom) /
    (camera.right - camera.left);
  cloud.update?.(
    (8 * renderer.domElement.width * camera.zoom) /
      (camera.right - camera.left),
    time < 5.12,
    mode === "original",
    camera,
    renderer.domElement,
  );
  renderer.render(world, camera);
});
