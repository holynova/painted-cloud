import * as T from "three";
export const sources = [
  "https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg",
  "https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg",
  "https://commons.wikimedia.org/wiki/File:A_Sunday_on_La_Grande_Jatte,_Georges_Seurat,_1884.png",
  "https://www.nga.gov/artworks/61383-lighthouse-honfleur",
  "https://commons.wikimedia.org/wiki/File:Starry_Night_Over_the_Rhone.jpg",
];
const url = (i) => import.meta.env.BASE_URL + "art/" + i;
const small = new Map();
export function prepare(i) {
  if (!small.has(i)) {
    const p = Promise.all([
      new T.TextureLoader().loadAsync(url(i) + "-sm.webp"),
      fetch(url(i) + ".bin").then(async (r) => {
        if (!r.ok) throw Error("depth");
        const data = new Uint8Array(await r.arrayBuffer());
        if (data.length !== 1 + 770 * data[0] * 14) throw Error("depth size");
        const depth = new T.DataTexture(
          data.subarray(1),
          770,
          data[0] * 14,
          T.RedFormat,
        );
        depth.minFilter = depth.magFilter = T.LinearFilter;
        depth.flipY = true;
        depth.needsUpdate = true;
        return depth;
      }),
    ]).catch((e) => {
      small.delete(i);
      throw e;
    });
    small.set(i, p);
  }
  return small.get(i);
}
export function painting(i, color, depth, uniforms, animation) {
  const ratio = color.image.height / color.image.width;
  const params = {
    ...uniforms,
    art: { value: color },
    relief: { value: depth },
    ratio: { value: ratio },
    grid: { value: new T.Vector2() },
    planar: { value: 0 },
    frame: { value: new T.Vector4() },
    frontal: { value: false },
  };
  // Sampling coordinates are computed on the GPU. Only one scalar attribute is needed for the draw count.
  const geo = new T.BufferGeometry();
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1.27, 0), 6);
  geo.setAttribute(
    "position",
    new T.BufferAttribute(new Uint8Array(2304 * 1920), 1),
  );
  const mat = new T.ShaderMaterial({
    uniforms: params,
    vertexShader: `
 uniform sampler2D art,relief;
 uniform float ratio,planar;
 uniform vec2 grid;
 ${animation
   .replace("attribute vec3 pigment;", "")
   .replace(
     "vec3 p=position;",
     `
 vec2 cell=vec2(mod(float(gl_VertexID),grid.x),floor(float(gl_VertexID)/grid.x));
 vec2 uv=(cell+.5)/grid;
 float z=texture2D(relief,uv).r;
 vec3 pigment=texture2D(art,uv).rgb;
 vec3 p=vec3((uv.x-.5)*8.,(uv.y-.5)*8.*ratio+1.27,(z-.5)*2.65*(1.-planar));
 `,
   )
   .replace(
     "float delay=.38*(p.x+3.9)+.23*p.y+.42*n;",
     "float delay=.355*(p.x+4.)+.64*uv.y+.39*n;",
   )
   .replace(
     "size*scale*(.67+.66*n)",
     "max(1.65,scale*1.68)*size*(.96+.08*n)",
   )}`,
    fragmentShader: `
    uniform sampler2D art;
    uniform vec4 frame;
    uniform bool frontal;
    varying vec3 tint;
    void main(){
      // Correct the sub-pixel offset within each splat when looking straight at the painting.
      if(frontal){
        vec2 uv=(gl_FragCoord.xy-frame.xy)/frame.zw+.5;
        if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
        gl_FragColor=texture2D(art,uv);
      }else{
        vec2 d=gl_PointCoord-.5;
        if(dot(d,d)>.25)discard;
        gl_FragColor=vec4(tint,1.);
      }
    }`,
  });
  const points = new T.Points(geo, mat);
  points.frustumCulled = false;
  // A full-resolution texture in the reference view avoids point-size aliasing at high zoom.
  const surface = new T.Mesh(
    new T.PlaneGeometry(8, 8 * ratio),
    new T.ShaderMaterial({
      uniforms: params,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D art;varying vec2 v;void main(){gl_FragColor=texture2D(art,v);}`,
    }),
  );
  surface.position.y = 1.27;
  const group = new T.Group();
  group.add(points, surface);
  let disposed = false;
  group.hd = async () => {
    const tex = await new T.TextureLoader().loadAsync(url(i) + ".webp");
    if (disposed) {
      tex.dispose();
      return;
    }
    params.art.value = tex;
    return tex.image.width;
  };
  group.update = (pixels, moving, planar, camera, canvas) => {
    const direction = camera.getWorldDirection(new T.Vector3());
    params.frontal.value =
      !moving && direction.z < 0 && Math.hypot(direction.x, direction.y) < 1e-5;
    const center = surface.position.clone().project(camera);
    params.frame.value.set(
      ((center.x + 1) * canvas.width) / 2,
      ((center.y + 1) * canvas.height) / 2,
      pixels,
      pixels * ratio,
    );
    surface.visible = planar && !moving;
    points.visible = !surface.visible;
    params.planar.value = planar ? 1 : 0;
    const cap = innerWidth < 800 ? 1152 : 2304;
    const cols = Math.min(
      moving ? Math.min(850, cap) : cap,
      Math.max(480, Math.ceil(pixels * 1.18)),
    );
    const rows = Math.round(cols * ratio);
    params.grid.value.set(cols, rows);
    geo.setDrawRange(0, cols * rows);
    params.scale.value = pixels / cols;
  };
  group.dispose = () => {
    disposed = true;
    if (params.art.value !== color) params.art.value.dispose();
    for (const obj of group.children) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  };
  return group;
}
