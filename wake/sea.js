import { wave, cap, smooth, distance, migration } from './tide.js';
import { atmosphere, U } from './weather.js';
import * as T from './three.mjs';
const { PI, sin, cos, abs, max, min, hypot } = Math,
  TAU = PI * 2;
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const color = (n) => new T.Color(n),
  vec = (...a) => new T.Vector3(...a);
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
document.querySelector('#view').append(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(49, 1, 0.15, 610);
scene.fog = new T.FogExp2(0xffe7b4, 0.0054);
const hemi = new T.HemisphereLight(0xfff3de, 0x73a7ac, 1.7),
  sun = new T.DirectionalLight(0xffdfac, 2.2);
sun.position.set(-40, 55, 20);
scene.add(hemi, sun);
// Reduce pixel load if the GPU cannot sustain the frame rate.
let quality = 1,
  frames = 0,
  elapsed = 0;
function adapt(dt) {
  if (dt <= 0) return;
  frames++;
  elapsed += dt;
  if (elapsed < 3) return;
  const fps = frames / elapsed;
  let next = fps < 34 ? max(0.59, quality - 0.14) : fps > 54 ? min(1, quality + 0.06) : quality;
  if (next !== quality) {
    quality = next;
    size();
  }
  frames = elapsed = 0;
}
function size() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.55, 1340 / innerHeight) * quality);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect > 1 ? 56 : 51;
  camera.updateProjectionMatrix();
}
size();
addEventListener('resize', size);
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
const group = (p, ...a) => add(p, new T.Group(), ...a);
const mats = new Map(),
  shapes = new Map();
function mesh(p, geo, col, ...a) {
  let mat = col;
  if (typeof col === 'number') {
    if (!mats.has(col))
      mats.set(col, new T.MeshLambertMaterial({ color: col, flatShading: true, side: T.DoubleSide }));
    mat = mats.get(col);
  }
  return add(p, new T.Mesh(geo, mat), ...a);
}
function shape(key, fn) {
  if (!shapes.has(key)) shapes.set(key, fn());
  return shapes.get(key);
}
function box(p, x, y, z, w, h, d, col) {
  let m = mesh(
    p,
    shape('box', () => new T.BoxGeometry()),
    col,
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  return m;
}
function gem(p, x, y, z, w, h, d, col, detail = 0) {
  let m = mesh(
    p,
    shape('gem' + detail, () => new T.IcosahedronGeometry(1, detail)),
    col,
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  return m;
}
function cone(p, x, y, z, w, h, r, col, n = 8) {
  let m = mesh(
    p,
    shape('c' + r + ':' + n, () => new T.CylinderGeometry(r, 1, 1, n)),
    col,
    x,
    y,
    z,
  );
  m.scale.set(w, h, w);
  return m;
}
function beam(p, start, end, r, col) {
  let a = vec(...start),
    b = vec(...end),
    dir = b.clone().sub(a);
  let m = cone(p, ...a.add(b).multiplyScalar(0.5).toArray(), r, dir.length(), 1, col, 5);
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), dir.normalize());
  return m;
}
// Bake each rigid model to one vertex-colored draw call.
const surface = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
// A cool water bounce and a gold rim pick out silhouettes against the sky.
surface.onBeforeCompile = (shader) => {
  shader.uniforms.dusk = U.night;
  shader.vertexShader =
    'varying float heightAboveSea;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nheightAboveSea=(modelMatrix*vec4(transformed,1.)).y;',
    );
  shader.fragmentShader =
    'varying float heightAboveSea; uniform float dusk;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
 float under=1.-smoothstep(-.6,3.5,heightAboveSea);
 outgoingLight=outgoingLight*(1.-under*.32)+under*vec3(.001,.028,.043);
 outgoingLight+=rim*vec3(.25,.16,.073)*(.45+.55*normal.y);
 outgoingLight+=vec3(.011,.027,.055)*dusk;
 if(diffuseColor.r>.86 && diffuseColor.g>.38 && diffuseColor.b<.14)outgoingLight+=vec3(.29,.106,.012)*(.6+dusk);
 #include <opaque_fragment>`,
    );
};
function bake(p) {
  let positions = [],
    colors = [],
    v = vec();
  p.updateMatrixWorld(true);
  let inv = p.matrixWorld.clone().invert();
  p.traverse((m) => {
    if (!m.isMesh) return;
    let mat = inv.clone().multiply(m.matrixWorld),
      g = m.geometry,
      attr = g.attributes.position,
      c = m.material.color;
    for (let i = 0; i < (g.index?.count ?? attr.count); i++) {
      v.fromBufferAttribute(attr, g.index ? g.index.getX(i) : i).applyMatrix4(mat);
      positions.push(v.x, v.y, v.z);
      colors.push(c.r, c.g, c.b);
    }
  });
  p.clear();
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return mesh(p, geo, surface);
}
const { sky, ocean } = atmosphere(scene);
const ship = group(scene),
  hull = group(ship);
const wood = 0x532837,
  oak = 0xaf5632,
  brass = 0xffb639,
  ivory = 0xffedbc,
  red = 0xe32821,
  blue = 0x083342;
for (let i = 0; i < 13; i++) {
  let z = i * 0.42 - 2.52,
    w = (1 - 0.72 * (i / 12) ** 3) * 2.22,
    y = 0.58 + 0.27 * (z / 2.52) ** 2;
  box(hull, 0, y, z, w, 0.9, 0.45, wood);
  box(hull, 0, y + 0.4, z, w + 0.08, 0.12, 0.46, brass);
  box(hull, 0, y + 0.49, z, w - 0.12, 0.12, 0.44, oak);
  for (let j of [-1, 1]) box(hull, j * (w * 0.5 - 0.03), y + 0.6, z, 0.1, 0.2, 0.46, blue);
}
beam(hull, [0, 1, 0], [0, 7, 0], 0.086, wood);

beam(hull, [0, 1, 1], [0, 2, 3.6], 0.084, oak);
for (let j of [-1, 1]) {
  beam(hull, [0, 6, 0], [j, 1.35, -2.34], 0.023, wood);

  cone(hull, 0.8 * j, 1.7, -2.55, 0.135, 0.4, 1, brass);
  cone(hull, 0.8 * j, 1.99, -2.55, 0.19, 0.2, 0, wood);
  box(hull, 0.68 * j, 1.38, -1.4, 0.48, 0.43, 0.5, oak);
}
box(hull, 0, 0.92, -2.77, 1.8, 0.48, 0.12, blue);
gem(hull, 0, 1, -2.87, 0.29, 0.29, 0.07, brass);
gem(hull, 0, 1.61, -1.96, 0.32, 0.47, 0.23, 0x22436a);
gem(hull, 0, 2, -1.96, 0.26, 0.26, 0.26, oak);
cone(hull, 0, 2.18, -1.96, 0.44, 0.18, 0.2, brass);
// Inlaid transom, rails, coiled ropes and oil lamps.
for (let j of [-1, 1]) {
  for (let i = 0; i < 7; i++) {
    let z = -2.45 + i * 0.61;
    beam(hull, [j, 1.1, z], [j, 1.61, z], 0.042, brass);
  }
  beam(hull, [j, 1.62, -2.48], [j, 1.62, 1.24], 0.046, wood);
  beam(hull, [j, 1.7, -2.38], [0, 5.63, 0], 0.014, ivory);
  for (let i = 0; i < 4; i++)
    box(hull, j * (0.32 + 0.17 * i), 0.94, -2.845, 0.08, 0.31, 0.065, brass).rotation.z = -j * 0.29;
  let lamp = new T.MeshBasicMaterial({ color: 0xffeda0 });
  mesh(
    ship,
    shape('lantern', () => new T.SphereGeometry(0.145, 8, 5)),
    lamp,
    0.8 * j,
    1.78,
    -2.64,
  );
}
beam(hull, [0, 6.7, 0], [0, 2, 3.6], 0.025, ivory);
beam(hull, [0, 6.3, 0], [0, 7.7, 0], 0.046, wood);
gem(hull, 0, 7.72, 0, 0.16, 0.16, 0.16, brass);
for (let j of [-1, 1]) beam(hull, [0, 1, -2.84], [j * 0.93, 1.28, -2.84], 0.04, brass);
// Twin luminous tide crystals set into the rails.
for (let k of [-1, 1]) {
  gem(hull, k * 1.03, 1.54, -1.28, 0.29, 0.22, 0.28, brass, 1);
  gem(hull, k * 1.03, 1.77, -1.28, 0.17, 0.27, 0.17, 0x36ffe9, 1);
}
bake(hull);
const yard = group(ship);
beam(yard, [-2.27, 6.31, 0], [2.27, 6.31, 0], 0.069, oak);
for (let j of [-1, 1]) {
  beam(yard, [0, 7.34, 0], [j * 2.23, 6.32, 0], 0.018, ivory);
  beam(yard, [j * 2.13, 6.31, 0], [j * 1.69, 2.53, 0], 0.021, wood);
}
bake(yard);
function fabric(kind) {
  const main = kind === 0,
    flag = kind === 1;
  let geo = new T.PlaneGeometry(1, 1, main ? 60 : 20, main ? 60 : 8),
    a = geo.attributes.position,
    uv = geo.attributes.uv,
    colors = [];
  let xy = [];
  for (let i = 0; i < a.count; i++) {
    let u = uv.getX(i),
      v = uv.getY(i),
      x = u - 0.5,
      y = v - 0.56,
      r = Math.hypot(x, y);
    let star = abs(x) + abs(y) * 0.85 < 0.064 || (abs(x) < 0.009 && r < 0.24) || (abs(y) < 0.009 && r < 0.23);
    let emblem = (r < 0.174 && r > 0.153) || star || (r < 0.112 && abs(abs(x) - abs(y)) < 0.014);
    let edge = min(u, 1 - u, v, 1 - v);
    let tint = flag
      ? 0xffad26
      : !main
        ? edge < 0.08
          ? brass
          : ivory
        : emblem || edge < 0.022
          ? 0xfff3bd
          : edge < 0.044
            ? 0xfbae34
            : v < 0.09 || v > 0.91
              ? 0x991730
              : 0xe22e22;
    colors.push(
      ...color(tint)
        .multiplyScalar(0.91 + 0.09 * cos(12 * PI * u))
        .toArray(),
    );
    xy.push([u, v, sin(PI * u), sin(PI * v)]);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  let m = mesh(main ? yard : ship, geo, surface);
  m.frustumCulled = false;
  return (t, fill, side) => {
    for (let i = 0; i < a.count; i++) {
      let [u, v, h, w] = xy[i],
        k = sin(t * 6 - u * 9 + v * 2.7);
      if (flag)
        a.setXYZ(
          i,
          -u * 2.6 * side + 0.15 * k * u,
          7.6 - (1 - v) * 0.51 * (1 - u * 0.87) + 0.22 * k * u,
          -u * 1.2 + 0.31 * k * u,
        );
      else if (main)
        a.setXYZ(
          i,
          (u - 0.5) * (3.34 + 0.92 * v + 0.32 * w),
          2.56 + 3.71 * v + 0.28 * (1 - v) * h,
          0.05 +
            (0.13 + fill * 0.9) * w * (0.59 + 0.41 * h) +
            0.032 * cos(12 * u * PI) * w +
            (0.17 - 0.14 * fill) * k * (1 - v),
        );
      else
        a.setXYZ(i, side * h * 0.68 * (1 - v) * fill, 1.94 + 4.6 * v + 0.18 * u, 0.32 + (1 - v) * 3.12 * u);
    }
    a.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
const sails = [0, 1, 2].map(fabric);
function island(site, index) {
  let r = random(site.seed),
    p = group(scene, site.x, 0, site.z),
    kind = site.kind;
  let land = group(p),
    town = kind === 'port',
    ruin = kind === 'cache',
    scale = town ? 1 : ruin ? 0.6 : 0.78;
  land.scale.setScalar(scale);
  const trees = [
      [0x076b61, 0x358344, 0xbacc47, 0x005049],
      [0xb92836, 0xff753a, 0xd24716, 0xfabc39],
      [0x214863, 0x488b9a, 0xb9e0e3, 0xdbefff],
    ][site.id % 3 || 0],
    rock = [0x344455, 0x596270, 0x947777, 0xb59375];
  if (town || ruin) {
    gem(land, 0, -1, 0, 17, 3.1, 14, 0xf4c685, 1);
    gem(land, 0, 0.2, 0, 14, 3.6, 12, 0x76a34c, 1);
    for (let i = 0; i < 28; i++) {
      let a = i * 2.399,
        d = 5 + r() * 9,
        x = sin(a) * d,
        z = cos(a) * d,
        h = z > 2 ? 1 : 1 + r() * 8;
      gem(land, x, 0, z, 2 + r() * 2, h + 1, 2 + r(), rock[i % 4], 0);
      if (z < 3) gem(land, x, h * 0.62, z, 2.3, h * 0.53, 2, trees[i % 4], 0);
      let tree = group(land, x * 0.76, h * 0.69 + 1, z * 0.77),
        height = 2 + r() * 4;
      cone(tree, 0, 1.5, 0, 0.22, 3, 0.6, wood);
      for (let j = 0; j < 3; j++)
        cone(tree, 0, 1.5 + j * height * 0.25, 0, 1.62 - 0.32 * j, height * 0.66, 0, trees[(i + j) % 4], 6);
    }
    for (let i = 0; i < (town ? 8 : 1); i++) {
      let x = i * 2.43 - 8,
        z = 5 + r() * 4,
        y = 2 + r();
      box(land, x, y, z, 2.26, 3, 2.8, ivory);
      cone(land, x, y + 2, z, 2.23, 1.91, 0.06, i % 3 ? 0xc23d2c : 0x245161, 4).rotation.y = PI / 4;
      box(land, x, y, z + 1.42, 0.68, 1.52, 0.09, wood);
      box(land, x + 0.78, y + 0.43, z + 1.43, 0.45, 0.6, 0.1, brass);
    }
    if (town) {
      let lighthouse = group(land, 3, 3, 2);
      for (let i = 0; i < 6; i++)
        cone(lighthouse, 0, 1 + i * 2, 0, 2.28 - 0.18 * i, 2, 0.93, i % 2 ? ivory : red, 12);
      cone(lighthouse, 0, 12, 0, 2, 0.5, 1, wood);
      cone(lighthouse, 0, 13, 0, 1.15, 2, 1, brass);
      cone(lighthouse, 0, 14.6, 0, 1.8, 1.46, 0, blue);
      cone(lighthouse, 0, 16, 0, 0.1, 2, 1, wood);
      box(land, 0, 1, 13, 3, 0.45, 9, oak);
      for (let j of [-1, 1])
        for (let k = 0; k < 4; k++) cone(land, 1.44 * j, 0.8, 10 + k * 2, 0.17, 2.2, 1, wood);
    } else {
      for (let j of [-1, 1]) box(land, j * 4, 9, 2, 2, 16, 3, ivory);
      box(land, 0, 16, 2, 12, 2, 4, ivory);
      gem(land, 0, 10, 2, 2.5, 4, 2.5, brass);
    }
  } else {
    for (let i = 0; i < 9; i++) {
      let a = (TAU * i) / 9,
        h = (i % 3 ? 4 : 10) + r() * 7;
      let m = cone(land, 12 * sin(a), 0, 12 * cos(a), 2.9, h, 0, 0x302844, 5);
      m.rotation.z = 0.32 * sin(a);
    }
  }
  if (town || ruin) {
    const snow = site.id === 2;
    for (let j = 0; j < 11; j++) {
      let x = (j - 5) * 4 + r() * 2,
        z = -9 - r() * 10;
      let h = 7 + (1 - abs(j - 5) / 6) * (10 + r() * 23);
      if (index === 0 && x > 0) h *= 0.61;
      let spire = cone(land, x, h * 0.41, z, 5 + r() * 4, h, 0.3, rock[j % 2], 7);
      spire.rotation.z = (r() - 0.5) * 0.32;
      gem(land, x, h * 0.86, z, 3.8, 2.84, 4, trees[j % 4]);
      for (let i = 0; i < 6; i++) {
        let height = r() * 4 + 2;
        cone(
          land,
          x + r() * 5 - 2.5,
          h * 0.89 + height * 0.55,
          z + r() * 3,
          1.23,
          height,
          0,
          trees[(i + j) % 4],
          5,
        );
      }
      for (let k = 0; k < 3; k++)
        gem(land, x + r() * 3, h * (0.27 + k * 0.15), z + 3, 2.5, 1.66, 3, trees[(k + j) % 4]);
    }
    // Long, tiered aqueduct and lantern roofs.
    for (let j = 0; j < 6; j++) {
      let x = -18 + j * 6;
      box(land, x, 7, -4, 1.62, 14, 2.5, 0xce9972);
      box(land, x, 13, -4, 6.1, 1.22, 2.6, ivory);
      box(land, x, 14, -4, 6.1, 0.52, 2.9, 0x60374a);
      for (let k = 0; k < 3; k++) box(land, x, 10 + k * 0.89, -4, 2.34 + k * 1.08, 0.92, 2.25, 0xaf8063);
      if (j % 2 === 1) {
        box(land, x, 15, -4, 2.1, 3, 2, ivory);
        cone(land, x, 17.9, -4, 2.31, 3, 0, site.id === 1 ? 0x5b1642 : blue, 4).rotation.y = PI / 4;
        beam(land, [x, 19, -4], [x, 21.6, -4], 0.073, brass);
        box(land, x + 1, 21, -4, 2, 0.76, 0.08, red);
      }
    }
    for (let j = 0; j < 18; j++) {
      let a = j * 2.4,
        d = 17 + r() * 5;
      if (cos(a) > 0.77) continue;
      gem(land, sin(a) * d, 0.13, cos(a) * d, 2 + r() * 2, 1 + r() * 5, 3, rock[j % 3], 0);
    }
    if (site.id === 1) {
      for (let j = 0; j < 5; j++) {
        box(land, -7, 8 + j * 3, 2, 5 - j * 0.43, 3.8, 4, red);
        cone(land, -7, 10 + j * 3, 2, 6 - j * 0.52, 2, 0.27, blue, 4).rotation.y = PI / 4;
      }
    }
    if (snow)
      for (let i = 0; i < 14; i++) cone(land, 18 * sin(i), 1, 18 * cos(i), 2.6, r() * 13, 0.03, 0x9ef1fa, 5);
  }

  bake(land);
  return p;
}
let lands = [],
  wyrms = [];
const scales = [0x056e7a, 0xb63c39, 0x654796, 0x233350];
function wyrm(id) {
  const root = group(scene),
    links = [],
    base = scales[id],
    fin = [0x71ffcf, 0xffaf34, 0xffadd5, 0xffd855][id];
  let head = group(root);
  gem(head, 0, 0, 0, 2.5, 2.1, 2.8, base, 1);
  gem(head, 0, -0.6, 1.96, 1.92, 1.35, 2.25, base, 1);
  gem(head, 0, -1.53, 2.12, 1.82, 0.51, 2, ivory);
  for (let s of [-1, 1]) {
    beam(head, [s * 1.27, 0.85, -0.3], [s * 2.9, 3.8, -3.8], 0.35, brass);
    gem(head, s * 1.57, 0.27, 1.68, 0.76, 0.7, 0.65, 0x141229, 1);
    gem(head, s * 1.66, 0.34, 2.04, 0.47, 0.41, 0.46, fin, 1);
    gem(head, s * 1.69, 0.33, 2.44, 0.08, 0.31, 0.075, wood);
    gem(head, s * 0.83, -0.45, 3.74, 0.25, 0.17, 0.16, wood);
    for (let j = 0; j < 4; j++) {
      let m = cone(head, s * 2, 0.18 - j * 0.48, -0.82, 1.1, 4.6 - j * 0.58, 0, fin, 4);
      m.rotation.z = -s * (0.86 + j * 0.38);
      m.rotation.x = -0.58;
    }
    for (let j = 0; j < 4; j++)
      cone(head, s * (1.42 - j * 0.23), -1.46, 2.8 + j * 0.33, 0.21, 0.64, 0, ivory, 5).rotation.x = PI;
  }
  for (let k = 0; k < id + 1; k++) {
    let dx = (k - id / 2) * 0.7;
    cone(head, dx, 2.15, 0, 0.43, 1.7 + id * 0.35, 0.02, fin, 5).rotation.z = -dx * 0.47;
  }
  if (id === 3) {
    mesh(head, new T.TorusGeometry(3.62, 0.12, 6, 48), brass, 0, 1, -1.8);
    for (let j = 0; j < 12; j++)
      gem(head, 3.6 * cos((j * PI) / 6), 1 + 3.6 * sin((j * PI) / 6), -1.8, 0.34, 0.34, 0.34, brass);
  }
  // Each species has a different silhouette. Sail fins, coral antlers,
  // a long translucent-looking crest and a solar crown.
  for (let j of [-1, 1]) {
    if (id === 0) {
      for (let n = 0; n < 6; n++) {
        const path = [j * (1.7 + 0.33 * n), 0.63 + sin(n * 0.56) * 1.21, 2.32 - n * 0.88];
        beam(head, [j * 1.23, 0.47, 0.25], path, 0.083, brass);
        beam(head, path, [j * (2.9 + 0.38 * n), path[1] + 0.4, 1.75 - n * 0.91], 0.08, brass);
      }
    } else if (id === 1) {
      for (let n = 0; n < 5; n++) {
        let x = j * (1.75 + n * 0.75),
          y = 1 + n * 1.1,
          z = -n * 0.65;
        beam(head, [x, y, z], [x + 0.75 * j, y + 1.1, z - 0.65], 0.31 - n * 0.044, brass);
        beam(head, [x, y, z], [x + 1.75 * j, y - 0.12, z - 0.92], 0.2 - n * 0.025, fin);
        gem(head, x + 1.75 * j, y - 0.12, z - 0.92, 0.24, 0.31, 0.24, brass);
      }
    } else if (id === 2) {
      for (let n = 0; n < 9; n++) {
        let m = gem(
          head,
          (3.5 + 0.18 * n) * j,
          2 - 0.5 * n,
          -1.64 - n * 0.29,
          4.35 - 0.12 * n,
          0.57,
          0.28,
          n % 2 ? fin : 0x956ccf,
          1,
        );
        m.rotation.z = j * (0.73 - 0.16 * n);
      }
    } else {
      for (let n = 0; n < 5; n++) {
        let m = cone(
          head,
          j * (2 + n * 0.71),
          1.43 - n * 0.68,
          -1.26,
          0.88,
          6 - n * 0.58,
          0.07,
          n % 2 ? 0x39406a : brass,
          5,
        );
        m.rotation.z = -j * (0.65 + n * 0.32);
      }
    }
    // Raised brows, cheek lines and whiskers.
    beam(head, [1.02 * j, 0.68, 2.46], [2.32 * j, 1.15, 1.47], 0.16, brass);
    for (let n = 0; n < 5; n++)
      gem(head, (1.91 - 0.115 * n) * j, -0.3 - n * 0.11, 1.54 + n * 0.37, 0.18, 0.12, 0.15, fin);
    for (let n = 0; n < 9; n++) {
      let p = (k) => [(1.5 + 0.45 * k) * j, -1.16 - 0.34 * k + sin(0.76 * k), 2.65 - 0.5 * k];
      beam(head, p(n), p(n + 1), 0.086 - n * 0.007, brass);
    }
  }
  bake(head);
  links.push(head);
  let body = group(root);
  gem(body, 0, 0, 0, 2, 1.95, 2, base, 1);
  gem(body, 0, -0.82, 0.1, 1.76, 1.27, 1.88, ivory, 0);
  cone(body, 0, 2, 0, 0.85, 2.4, 0, fin, 4).rotation.x = -0.46;
  for (let j of [-1, 1]) {
    for (let n = 0; n < 3; n++)
      gem(body, j * (1.61 + 0.16 * n), 0.87 - 0.51 * n, 0.49, 0.25, 0.22, 0.58, n === 1 ? fin : brass);
    if (id > 0) {
      let m = gem(body, j * 1.84, 0.48, -0.63, 1.14, 0.19, 0.57, fin);
      m.rotation.y = j * 0.68;
    }
  }
  bake(body);
  links.push(body);
  for (let i = 2; i < 30; i++) {
    let part = body.clone();
    root.add(part);
    links.push(part);
  }
  return { root, links, id };
}
export function build(sites) {
  for (let m of lands) {
    m.traverse((o) => o.geometry?.dispose());
    scene.remove(m);
  }
  history = [];
  lastTrail = -1;
  camSwing = 0;
  lands = sites.map(island);
  for (let w of wyrms) w.root.visible = false;
  if (!wyrms.length) wyrms = scales.map((_, i) => wyrm(i));
}
function animateDragon(w, t, focus, hit) {
  let { root, links, id } = w;
  for (let i = 0; i < links.length; i++) {
    let d = i / 30,
      k = i * (1 - 0.24 * d * d),
      a = t * 1.33 - k * 0.27,
      q = links[i];
    let bend = focus ? Math.min(1, d * 7) : 1;
    q.position.set(
      (focus ? 1.85 + bend * 6 : 4.9) * sin(a * 0.62) - d * 4,
      (focus ? 7.5 : 5) + (focus ? 1.55 + 4 * bend : 6.5) * cos(a) - d * 5,
      -1.34 * k + 1.35 * sin(a),
    );
    if (focus && id === 3) q.position.y += 0.62 * sin(t * 3 - i * 0.1);
    q.scale.setScalar((1 - 0.82 * d ** 3) * 1.03);
    if (i === 0) {
      q.rotation.y = -0.35 * sin(a * 0.62);
      q.rotation.x = 0.17 + 0.14 * cos(a) + hit * 0.4;
    } else q.lookAt(links[i - 1].getWorldPosition(vec()));
  }
}
const plain = (c) => new T.MeshBasicMaterial({ color: c });
const fire = new T.MeshLambertMaterial({ color: 0xff271a, emissive: 0x921c07, flatShading: true }),
  gold = plain(0xffe575),
  pearl = plain(0xfff9d5),
  aqua = plain(0x34fff7);
function instances(geo, mat, n) {
  let pool = new T.InstancedMesh(geo, mat, n),
    obj = new T.Object3D();
  pool.frustumCulled = false;
  pool.count = 0;
  scene.add(pool);
  return {
    pool,
    put(x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
      if (pool.count >= n) return;
      obj.position.set(x, y, z);
      obj.rotation.set(rx, ry, rz, 'YXZ');
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      pool.setMatrixAt(pool.count++, obj.matrix);
    },
  };
}
const chip = new T.IcosahedronGeometry(1),
  circle = new T.TorusGeometry(1, 0.042, 6, 44);
const spray = instances(chip, pearl, 270),
  spark = instances(chip, gold, 220),
  cold = instances(chip, aqua, 180),
  hot = instances(chip, fire, 450),
  redRing = instances(circle, fire, 60),
  lightRing = instances(circle, gold, 30),
  blueRing = instances(circle, aqua, 18),
  cloud = instances(
    chip,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.38, color: 0xbbeaff, depthWrite: false }),
    185,
  );
// Instanced, camera-facing halos for the lighthouse, pearls and song notes.
const haloMaterial = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `varying vec2 tc;
 void main(){
  tc=uv*2.-1.;vec4 loc=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
  loc.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);gl_Position=projectionMatrix*loc;
 }`,
  fragmentShader: `varying vec2 tc;
 void main(){
 float f=max(0.,1.-dot(tc,tc));
 gl_FragColor=vec4(1.,.61,.13,.33*f*f*f+.24*pow(f,10.));
 }`,
});
const halos = instances(new T.PlaneGeometry(2, 2), haloMaterial, 94);

const allPools = [halos, spray, spark, cold, hot, redRing, lightRing, blueRing, cloud];
const flock = Array.from({ length: 15 }, () => {
  let g = group(scene);
  for (let j of [-1, 1]) {
    let wing = group(g);
    gem(wing, j * 0.31, 0, 0, 0.45, 0.079, 0.22, ivory);
    gem(wing, j * 0.89, -0.11, -0.08, 0.47, 0.057, 0.148, blue).rotation.z = -j * 0.25;
    bake(wing);
  }
  gem(g, 0, -0.07, 0, 0.115, 0.12, 0.45, ivory);
  return g;
});
const wings = [];
for (let j of [-1, 1]) {
  const wing = group(ship, 0.8 * j, 1.36, 0.65);
  for (let i = 0; i < 14; i++) {
    const feather = gem(
      wing,
      j * (1.95 - i * 0.061),
      0.18 * sin(i * 0.28),
      0.85 - i * 0.24,
      2.43 - 0.067 * i,
      0.065,
      0.26,
      i % 4 === 0 ? brass : ivory,
    );
    feather.rotation.y = j * (0.12 + i * 0.037);
  }
  beam(wing, [0, 0, 1], [j * 4.1, 0, 0.23], 0.075, brass);
  bake(wing);
  wings.push(wing);
}
const ghost = group(scene);
let phantom = new T.MeshBasicMaterial({
  color: 0x98ffec,
  transparent: true,
  opacity: 0.62,
  side: T.DoubleSide,
});
let reflection = hull.children[0].clone();
reflection.material = phantom;
ghost.add(reflection);
mesh(ghost, new T.PlaneGeometry(3.92, 3.45), phantom, 0, 4.37, 0).rotation.y = 0.43;
const whale = group(scene);
gem(whale, 0, 0, 0, 3.45, 3.24, 9, 0x133553, 2);
gem(whale, 0, -0.87, 0.8, 3.28, 2.52, 8.04, 0xa7dbd6, 1);
gem(whale, 0, 0.3, -7, 1.7, 1.67, 5, 0x135065, 1);
for (let j of [-1, 1]) {
  gem(whale, j * 2.63, 0.5, -11, 3.5, 0.33, 1.41, blue, 1).rotation.y = -0.34 * j;
  gem(whale, j * 4.12, -1, 0.28, 3.67, 0.29, 1.48, 0x12374b, 1).rotation.y = 0.67 * j;
  gem(whale, j * 2.92, 0.1, 3.7, 0.24, 0.24, 0.24, brass);
  for (let k = 0; k < 9; k++) gem(whale, j * 2.9, 0.36, 1.7 - k * 0.55, 0.1, 0.07, 0.12, ivory);
}
bake(whale);
let history = [],
  prevBoat = vec(),
  lastTrail = 0,
  camSwing = 0;
const point = vec();
function project(p) {
  point.copy(p).project(camera);
  return {
    x: (0.5 + point.x / 2) * innerWidth,
    y: (0.5 - point.y / 2) * innerHeight,
    visible: point.z < 1 && point.z > -1,
  };
}
function foam(x, z, a, t, v, storm, flying) {
  if (prevBoat.distanceTo(ship.position) > 6 || !v) history = [];
  if (t - lastTrail > 0.075 && v > 0.09 && flying < 0.3) {
    history.unshift({ x, z, a, t });
    lastTrail = t;
    if (history.length > 40) history.pop();
  }
  prevBoat.copy(ship.position);
  for (let i = 0; i < history.length; i++) {
    let p = history[i],
      age = t - p.t;
    if (age > 2.9) continue;
    for (let j of [-1, 1]) {
      let w = (0.52 + age * 1.16) * j,
        X = p.x + w * cos(p.a),
        Z = p.z - w * sin(p.a);
      let y = wave(X, Z, t, storm) + 0.055,
        r = (1 - age / 3) * v;
      spray.put(X, y, Z, 0.29 * r, 0.05 * r, 0.68 * r, 0, p.a - 0.13 * j);
      cold.put(X + 0.27 * sin(i * 3), y - 0.04, Z + 0.14 * cos(i), 0.29 * r, 0.083 * r, 0.42 * r, 0, p.a);
    }
  }
  for (let i = 0; i < 74 && v > 0.1 && flying < 0.3; i++) {
    let u = (t * 1.28 + i * 0.618) % 1,
      j = i % 2 ? 1 : -1,
      k = (0.65 + u * 1.7) * j,
      d = 1.34 - u * 4.6;
    let X = x + k * cos(a) - d * sin(a),
      Z = z - k * sin(a) - d * cos(a);
    spray.put(
      X,
      ship.position.y + 0.13 + sin(u * PI) * (0.51 + 0.43 * cos(i * 17)) * v,
      Z,
      (1 - u) * 0.107 * v,
    );
  }
}
function beacon(o, t, kind) {
  let x = o.x,
    z = o.z,
    high = kind === 'arch' ? 7 : kind === 'rescue' ? 2.4 : 14;
  if (kind === 'arch') {
    lightRing.put(x, 1, z, 9.9, 9.9, 9.9, 0, o.heading);
    for (let j = 0; j < 19; j++) {
      let u = (PI * j) / 18,
        k = cos(u) * 10.5;
      halos.put(x + cos(o.heading) * k, 1 + sin(u) * 10.5, z - sin(o.heading) * k, 2.83);
      spark.put(x + cos(o.heading) * k, 1 + sin(u) * 10.5, z - sin(o.heading) * k, 0.27);
    }
  } else if (kind === 'rescue') {
    blueRing.put(x, 0.65, z, 9, 9, 9, PI / 2);
    spark.put(x, 2, z, 1.12, 2, 1.12, 0, t);
    for (let i = 0; i < 15; i++) spray.put(x + sin(i * 3) * 2, 1.25, z + cos(i * 3) * 2, 1, 0.55, 0.62);
  }
  if (kind !== 'arch') {
    for (let i = 0; i < 44; i++) {
      let j = (t * 5 + i) % 44,
        l = (44 - j) * 0.032;
      spark.put(x + l * cos(j + t), j + high, z + l * sin(j + t), 0.22 + 0.13 * l, 0.77, 0.18);
      if (i % 3 === 0) halos.put(x, j + high, z, 3.22, 5, 2);
    }
  }
}
function encounter(w, b, s, t, ctx) {
  const dive = b.phase === 'dive';
  w.root.position.set(0, 0, 0);
  w.root.rotation.set(0, 0, 0);
  w.root.scale.setScalar(1);
  for (let i = 0; i < w.links.length; i++) {
    const l = w.links[i],
      p = b.chain[i],
      q = b.chain[max(0, i - 1)],
      a = i ? Math.atan2(q.x - p.x, q.z - p.z) : b.yaw;
    let k = cap(i / 7),
      r = sin(t * 3 - i * 0.39) * k * 1.24;
    l.position.set(
      p.x + r * cos(a),
      b.y * (1 - k) + k * (2.4 * sin(t * 2.5 - i * 0.46) - 0.1) + (dive ? min(0, b.y) * k : 0),
      p.z - r * sin(a),
    );
    l.rotation.set(i ? 0 : 0.17 + 0.13 * cos(t * 3) + b.hit * 2, a, 0, 'YXZ');
    l.scale.setScalar((1.26 + b.id * 0.05) * (1 - 0.79 * (i / 30) ** 3));
    if (i && abs(l.position.y) < 1.1)
      spray.put(p.x + 1.65 * cos(a), 1, p.z - 1.65 * sin(a), 0.61, 0.18, 0.62);
  }
  const neck = w.links[2].position;
  if (!b.victory) {
    if (b.id !== 3) {
      for (let k of [-0.27, 0, 0.27])
        lightRing.put(neck.x + sin(b.yaw) * k, neck.y, neck.z + cos(b.yaw) * k, 3.14, 3.14, 3.14, 0, b.yaw);
    }
    if (b.phase === 'recover') {
      let r = 5 + 0.65 * sin(t * 8);
      lightRing.put(b.x, 1.35, b.z, r, r, r, PI / 2);
      halos.put(b.x, b.y, b.z, 9);
    }
  } else {
    const age = b.victory;
    for (let i = 0; i < 88; i++) {
      const a = i * 2.4,
        r = age * (6 + (i % 17));
      spark.put(
        neck.x + cos(a) * r,
        neck.y + age * (12 + (i % 9)) - age * age * 14,
        neck.z + sin(a) * r,
        0.43,
        0.63,
        0.34,
        age * 5,
        a,
      );
    }
    for (let i = 0; i < 3; i++) {
      const r = 4 + age * (12 + i * 7);
      blueRing.put(b.x, 1.2, b.z, r, r, r, PI / 2);
    }
    halos.put(neck.x, neck.y, neck.z, 28 * (1 - age));
  }

  if (b.phase === 'warn' || b.phase === 'ram') {
    const pulse = 0.5 + 0.5 * sin(22 * t);
    halos.put(b.x + 4 * sin(b.yaw), b.y - 0.8, b.z + 4 * cos(b.yaw), 6 + pulse * 3);
    for (let i = 0; i < 20; i++)
      hot.put(b.x + sin(i * 1.4 + t) * 3, b.y + cos(i * 1.4 + t) * 3, b.z + sin(i * 3) * 2, 0.27);
  }
  for (const v of b.shots) {
    const u = cap(v.age * 6);
    const source = ship.localToWorld(vec(-v.side * 1.03, 1.8, -1.28));

    if (v.age < 0.15) halos.put(source.x, source.y, source.z, 1 - v.age * 6);

    const x = source.x + (v.x - source.x) * u,
      y = source.y + (v.y - source.y) * u,
      z = source.z + (v.z - source.z) * u;
    for (let j = 0; j < 10; j++) {
      let f = j * 0.056;
      cold.put(x + (source.x - x) * f, y + (source.y - y) * f, z + (source.z - z) * f, 0.39 - j * 0.034);
    }
    halos.put(x, y, z, 2.1);
  }
  for (const p of b.sparks)
    for (let i = 0; i < 25; i++) {
      const r = p.age * (6 + (i % 10));
      (p.red ? hot : cold).put(
        p.x + cos(i * 2.4) * r,
        p.y + sin(i * 4) * r,
        p.z + sin(i * 2.4) * r,
        0.52 - p.age,
      );
    }
  for (let i = 0; i < 36; i++) {
    const p = b.chain[i % 13];
    const age = (i * 0.37 + t * 1.7) % 1;
    spray.put(
      p.x + sin(i * 7 + t) * (1.5 + 2.8 * age),
      0.5 + 6 * age * (1 - age),
      p.z + cos(i * 7 + t) * 2.7,
      0.18 * (1 - age),
      0.38 * (1 - age),
      0.16 * (1 - age),
    );
  }
}
function chaseCamera(s, b, ctx, t, dt) {
  const look = ctx.look ?? (ctx.side * PI) / 2;
  camSwing = smooth(camSwing, look, 14, dt);
  const pan = cap(abs(camSwing) / 1.08),
    view = s.a - camSwing,
    back = 10.8 - 9.5 * pan;
  const lean = (1 - pan) * 2.18;
  let x = s.x + sin(s.a) * back + cos(s.a) * lean,
    z = s.z + cos(s.a) * back - sin(s.a) * lean;
  const jolt = b.flash * 0.42 * sin(t * 53);
  const eye = ship.localToWorld(vec(0, 2.39, -1.28));
  x = x * (1 - pan) + eye.x * pan;
  z = z * (1 - pan) + eye.z * pan;
  const y = (6.2 + ship.position.y * 0.46) * (1 - pan) + pan * eye.y + jolt;
  ctx.elevation = smooth(ctx.elevation || 0, (ctx.lift || 0) * 0.135, 13, dt);
  const lift = ctx.elevation;
  camera.position.set(x, y, z);
  camera.lookAt(x - 20 * sin(view), y + 20 * (-0.122 * (1 - pan) + pan * (0.084 + lift)), z - 20 * cos(view));
  camera.rotateZ(-s.heel * 0.27 + 0.018 * sin(t * 2.2) + jolt * 0.2);
  camera.updateMatrixWorld();
  const dir = vec(0, 0, -1).applyQuaternion(camera.quaternion);
  ctx.aim =
    ctx.side && abs(camSwing) > 1 && Math.sign(camSwing) === ctx.side
      ? { side: ctx.side, x, y, z, dx: dir.x, dy: dir.y, dz: dir.z }
      : null;
}
let city = null;
function makeCity() {
  const root = group(scene),
    town = group(root),
    rand = random(4001);
  for (let i = 0; i < 52; i++) {
    const a = i * 2.4,
      d = 7 + Math.sqrt(i / 51) * 36,
      m = group(town, sin(a) * d, -1.6, cos(a) * d);
    const levels = 2 + Math.floor(rand() * 5 + (1 - d / 44) * 5);
    m.rotation.y = a;
    let roof = [0x097783, 0x294574, 0xb33d2c, 0x268395][i % 4];
    cone(m, 0, 1, 0, 4.6, 6, 0.84, 0x345465);
    for (let j = 0; j < levels; j++) {
      let w = 3.2 - j * 0.13;
      cone(m, 0, j * 2.84 + 4, 0, w, 3, 1, i % 3 ? 0xe0b889 : 0xc08f66, 8);
      cone(m, 0, j * 2.84 + 5.36, 0, w + 0.45, 0.36, 1, brass);
      for (let k = 0; k < 6; k++) {
        let v = (k * TAU) / 6;
        let pane = box(
          m,
          0.94 * w * sin(v),
          j * 2.84 + 4,
          0.94 * w * cos(v),
          0.64,
          1.38,
          0.26,
          (i + j + k) % 3 ? 0xffd550 : 0x12546a,
        );
        pane.rotation.y = v;
      }
    }
    let y = levels * 2.84 + 2.9;
    cone(m, 0, y + 2.9, 0, 4.1, 6.4, 0.12, roof);
    cone(m, 0, y + 7.3, 0, 0.17, 4, 0.55, brass);
    gem(m, 0, y + 9.27, 0, 0.4, 0.65, 0.4, brass);
  }
  for (let j = 0; j < 10; j++) {
    let a = (j * TAU) / 10;
    cone(town, sin(a) * 6, 17, cos(a) * 6, 1.53, 42, 0.6, ivory);
    cone(town, sin(a) * 6, 41, cos(a) * 6, 2, 9, 0.02, brass);
  }
  gem(town, 0, 37, 0, 9, 10, 9, 0x005270, 2);
  for (let i = 0; i < 16; i++) {
    let a = (i * TAU) / 16;
    for (let k = 0; k < 8; k++) {
      let p = (j) => [
        9.23 * sin(a) * cos(j * 0.19),
        37 + 10.33 * sin(j * 0.19),
        9.23 * cos(a) * cos(j * 0.19),
      ];
      beam(town, p(k), p(k + 1), 0.16, brass);
    }
    let x = 41 * sin(a),
      z = 41 * cos(a);
    beam(town, [x, 2, z], [x, 19, z], 0.17, brass);
    box(town, x + 0.84, 15, z, 1.7, 6, 0.13, i % 2 ? red : blue);
  }
  for (let j = 0; j < 7; j++) {
    let a = (j * TAU) / 7;
    let bridge = group(town, 0, 0, 0);
    bridge.rotation.y = a;
    box(bridge, 0, 5, 31, 2, 0.61, 46, ivory);
    for (let i = 0; i < 7; i++) box(bridge, 0, 2, 12 + i * 6, 1.71, 6, 1.3, 0xbf7654);
  }
  cone(town, 0, 47, 0, 2, 9, 0.04, brass);
  bake(town);
  let orbits = group(root, 0, 50, 0);
  for (let i = 0; i < 3; i++) {
    let m = mesh(orbits, new T.TorusGeometry(6 + i * 2, 0.13, 5, 48), gold);
    m.rotation.set(i * 1.1, (i * PI) / 3, 0);
  }
  return { root, orbits };
}
function finale(S, t, dt) {
  city ??= makeCity();
  let age = S.sceneTime || 0,
    rise = cap(age / 6),
    h = rise * rise * (3 - 2 * rise);
  city.root.visible = true;
  city.root.position.y = -53 * (1 - h);
  city.orbits.rotation.set(age * 0.45, age * 0.29, 0);
  let a = age * 0.085;
  camera.position.set(sin(a) * 129, 7 + 20 * h, cos(a) * 129);
  camera.lookAt(0, 5 + 5 * h, 0);
  camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  ocean.position.set(0, 0, 0);
  U.shore.value.set(0, 43, 0);
  U.storm.value = 0;
  U.night.value = 0.82 - h * 0.53;
  U.sunset.value = 0.93;
  U.sunDir.value.set(0.33, 0.19, -1).normalize();
  scene.fog.density = 0.0037;
  sun.position.set(42, 36, 31);
  scene.fog.color.set(0xffc3a9);
  hemi.intensity = 2;
  sun.intensity = 2.75;
  ship.visible = false;
  ghost.visible = false;
  whale.visible = false;
  for (let m of [...flock, ...lands]) m.visible = false;
  for (let k of allPools) k.pool.count = 0;
  for (let [i, w] of wyrms.entries()) {
    w.root.visible = i < 3;
    let a = (i * TAU) / 3 - age * 0.32;
    w.root.position.set(sin(a) * 54, 12 + h * 11 + 7 * sin(t + i), cos(a) * 54);
    w.root.rotation.y = a - PI / 2;
    w.root.scale.setScalar(0.74);
    animateDragon(w, t + i, false, 0);
  }
  for (let i = 0; i < 162; i++) {
    let k = i * 2.39,
      r = 50 + 4 * cos(i * 32 + t);
    spray.put(sin(k) * r, 1.6 + sin(i + t) * 1.1 + (1 - h) * 4, cos(k) * r, 1.65, 0.65, 2);
    spark.put(sin(k) * r, (i * 0.42 + age * 6) % 60, cos(k) * r, 0.24);
  }
  for (let j = 0; j < 3; j++) {
    let r = 12 + ((age * 11 + 24 * j) % 78);
    if (age < 8) blueRing.put(0, 1.2, 0, r, r, r, PI / 2);
    for (let i = 0; i < 24; i++) halos.put(32 * sin(i * 3.7), 8 + j * 5, 32 * cos(i * 3.7), 3);
  }
  for (let k of allPools) {
    k.pool.visible = k.pool.count > 0;
    k.pool.instanceMatrix.needsUpdate = true;
  }
  renderer.render(scene, camera);
}

export function draw(S, t, mode, ctx = {}) {
  let { fight: b, run, side = 0, goal, dt = 0.016 } = ctx;
  adapt(dt);
  if (S.ending) {
    U.time.value = t;
    return finale(S, t, dt);
  }
  if (city) city.root.visible = false;
  ship.visible = true;
  let title = !S.edition,
    a = title ? 0 : S.a,
    flight = b || title ? 0 : S.flight || 0;
  let speed = title ? 0.65 : cap(S.speed / 16);
  let night = title ? 0 : cap((0.32 - cos(S.clock * 0.019)) / 1.18),
    sunset = title ? 0.36 : max(0, 1 - abs(cos(S.clock * 0.019) - 0.22) * 2.06);
  let storm =
    run?.id === 1
      ? 0.84
      : b
        ? [0.12, 0.4, 0.55, 0.92][b.id]
        : title
          ? 0
          : cap((sin(S.clock * 0.059 + S.x * 0.006) - 0.62) * 1.8);
  let winter = title ? 0 : cap(-S.x / 260);
  let flash = run?.stun || b?.flash || 0;
  if (storm > 0.68 && sin(t * 1.62) > 0.97) flash += max(0, cos(t * 45)) * 0.62;
  for (let k of allPools) k.pool.count = 0;
  U.storm.value = storm;
  U.time.value = t;
  U.night.value = night;
  U.sunset.value = sunset;
  U.winter.value = winter;
  U.flash.value = flash;
  U.speed.value = speed * (1 - flight);
  U.sunDir.value
    .set(title ? -0.354 : sin(S.clock * 0.013) * 0.78 - 0.18, title ? 0.214 : 0.11 + 0.17 * (1 - sunset), -1)
    .normalize();
  hemi.intensity = 1.88 - night * 0.78 - storm * 0.51 + flash;
  sun.intensity = 2.22 - night * 1.42 - storm * 0.67;
  sun.position.copy(U.sunDir.value).multiplyScalar(42);
  sun.position.y = 25;
  scene.fog.color.setRGB(0.88, 0.78, 0.66).lerp(color(0x33518d), night).lerp(color(0x516283), storm);
  scene.fog.density = 0.0046 + storm * 0.0041;
  let x = S.x,
    z = S.z;
  let W = (u, d) => wave(x + u * cos(a) - d * sin(a), z - u * sin(a) - d * cos(a), t, storm);

  let y = flight * 17 + 0.11 + W(0, 0) * (1 - flight) * 0.85;
  ship.scale.setScalar(title ? 1 : b ? 1 : 0.74);
  ship.position.set(x, y, z);
  let roll = title ? -0.107 : S.heel;
  let pitch = (W(0, 1.5) - W(0, -1.5)) * 0.26;
  ship.rotation.set(-pitch * (1 - flight), a + PI, roll + (W(-1, 0) - W(1, 0)) * 0.23 * (1 - flight), 'YXZ');
  yard.rotation.y = title ? -0.34 : b ? -0.47 : S.boom;
  for (let f of sails)
    f(t, cap(0.19 + (title || b ? 0.78 : S.drive)), title ? 1 : -Math.sign(yard.rotation.y) || 1);
  for (let [i, g] of wings.entries()) {
    g.visible = flight > 0.03;
    g.rotation.z = (i ? 1 : -1) * (0.14 + 0.26 * cos(t * 3));
    g.scale.setScalar(flight);
  }
  U.boat.value.copy(ship.position);
  U.forward.value.set(-sin(a), 0, -cos(a));
  const fov = b ? (camera.aspect > 1 ? 68 : 64) : camera.aspect > 1 ? 56 : 51;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  if (b) chaseCamera(S, b, ctx, t, dt);
  let view = title ? 0.48 + 0.032 * sin(t * 0.23) : S.cam;
  if (!b) {
    let station = -(ctx.look ?? side * PI * 0.5);
    camSwing = smooth(camSwing, station, 8, dt);
    let pan = cap(abs(camSwing) / 1.57);
    view += camSwing;
    const back = (title ? 18.9 : 12.7 + flight * 5 + speed * 1.1) * (1 - pan) + 8.75 * pan;
    camera.position.set(
      x + sin(view) * back,
      (1 - pan) * (title ? 5.82 : 6.65 + flight * 20) + pan * (6.2 + flight * 17) + 0.17 * W(0, -2),
      z + cos(view) * back,
    );
    camera.lookAt(x - sin(view) * 13, title ? 5.41 : 2.55 + flight * 14 + pan * 1.6, z - cos(view) * 13);
    camera.rotateZ(-roll * 0.16 + 0.015 * sin(t * 0.93));
    camera.updateMatrixWorld();
  }
  U.shore.value.set(2000, 0, 2000);
  let closest = 999;
  for (let [j, l] of lands.entries()) {
    let o = S.sites[j],
      d = distance(o, S);
    l.visible = !b && d < 355 && !(d < 37 && cos(Math.atan2(x - o.x, z - o.z) - view) < -0.56);
    if (l.visible && d < closest && (o.kind === 'port' || o.kind === 'cache')) {
      U.shore.value.set(o.x, o.kind === 'port' ? 18 : 11, o.z);
      closest = d;
    }
    if (o.kind === 'port' && l.visible) halos.put(o.x + 3, 16, o.z, 3.7 + sin(t * 3));
    if (o.kind !== 'beast' && o.kind !== 'crown') continue;
    let w = wyrms[o.id];
    if (b) {
      w.root.visible = b.id === o.id;
      if (!w.root.visible) continue;
      encounter(w, b, S, t, ctx);
      continue;
    }
    if (o.done && flight > 0.02 && o.id < 3) {
      let k = [-1, 1, 0][S.songs.indexOf(o.id)],
        advance = k ? 14 : 31;
      w.root.visible = true;
      w.root.rotation.y = a + PI;
      w.root.position.set(
        x + 4.8 * k * cos(a) - advance * sin(a),
        flight * 18 - 2.7,
        z - 4.8 * k * sin(a) - advance * cos(a),
      );
      w.root.scale.setScalar(0.46);
      animateDragon(w, t * 1.42 + o.id, false, 0);
      continue;
    }
    w.root.visible = !o.done && d < 290;
    if (!w.root.visible) continue;
    w.root.position.set(o.x, 0, o.z);
    w.root.rotation.y = Math.atan2(x - o.x, z - o.z);
    w.root.scale.setScalar(o.id === 3 ? 2.31 : 1.4);
    animateDragon(w, t + o.id, false, 0);
  }

  ghost.visible = run?.id === 2;
  if (ghost.visible) {
    const n = run.route.length,
      index = cap((run.clock / run.limit) * n, 0, n - 0.001),
      k = Math.floor(index),
      p = k ? run.route[k - 1] : run.start,
      q = run.route[k];
    const u = index - k;
    ghost.position.set(p.x + (q.x - p.x) * u, 0, p.z + (q.z - p.z) * u);
    ghost.position.y = wave(ghost.position.x, ghost.position.z, t, storm);
    ghost.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i < 24; i++)
      cold.put(ghost.position.x + 1.5 * sin(i + t), i % 6, ghost.position.z + 1.6 * cos(i + t), 0.115);
  }
  if (run) {
    for (let i = run.index; i < min(run.route.length, run.index + 3); i++) {
      let o = run.route[i],
        p = run.route[i - 1] || S;
      o.heading = Math.atan2(p.x - o.x, p.z - o.z);
      if (i === run.index) beacon(o, t, run.id === 1 ? 'rescue' : 'arch');
      else lightRing.put(o.x, 1, o.z, 9.9, 9.9, 9.9, 0, o.heading);
    }
    for (let q of run.strikes) {
      redRing.put(q.x, 0.86, q.z, 7.5, 7.5, 7.5, PI / 2);
      redRing.put(q.x, 1, q.z, max(0.1, q.ttl * 3), max(0.1, q.ttl * 3), max(0.1, q.ttl * 3), PI / 2);
      if (q.spent)
        for (let i = 0; i < 46; i++) spray.put(q.x + 0.7 * sin(i * 4), i, q.z + 0.7 * sin(i), 0.72, 1, 0.72);
    }
  } else if (goal && !b) beacon(goal, t, 'marker');
  foam(x, z, a, t, speed, storm, flight);
  ctx.salvage = null;
  if (!b && !title) {
    for (let p of S.pearls || [])
      if (!p.taken && distance(p, S) < 123) {
        if (side && !run && distance(p, S) < 102) {
          let q = project(vec(p.x, 1.7, p.z));
          if (
            q.visible &&
            q.x > 22 &&
            q.x < innerWidth - 22 &&
            q.y > 110 &&
            q.y < innerHeight - 155 &&
            (!ctx.salvage || Math.abs(q.x - innerWidth / 2) < Math.abs(ctx.salvage.x - innerWidth / 2))
          )
            ctx.salvage = { ...q, p };
        }
        halos.put(p.x, 1.7, p.z, 3.7);
        spark.put(p.x, 1.7 + sin(t * 3) * 0.36, p.z, 0.75, 1.31, 0.75, 0, t);
        lightRing.put(p.x, 0.53, p.z, 2.45, 2.45, 2.45, PI / 2);
      }
  }
  for (let i = 0; i < flock.length; i++) {
    let bird = flock[i],
      q = t * 0.17 + i * 0.13;
    bird.visible = !b;
    let home = S.sites[3 * (i % 3)] || S.sites[0];
    bird.position.set(home.x + 43 * sin(q), 13 + (i % 5) + 1.1 * sin(i + t * 0.72), home.z + 51 * cos(q));
    bird.rotation.y = q + PI / 2 + 0.47;
    bird.children[0].rotation.z = sin(5 * t + i) * 0.49;
    bird.children[1].rotation.z = -bird.children[0].rotation.z;
  }
  whale.visible = !title && !b && !run;
  if (whale.visible) {
    const p = migration(S.sites[0], S.clock);
    whale.position.set(p.x, p.y, p.z);
    whale.rotation.set(p.pitch, p.yaw, 0.18, 'YXZ');
    whale.visible = p.y > -6 && distance(S, p) < 210;
  }
  if (storm > 0.49)
    for (let j = 0; j < 172; j++) {
      let u = (j * 0.616 + t * 1.34) % 1;
      cloud.put(
        x + sin(j * 31) * 13 + u * 3,
        19 * (1 - u),
        z + cos(j * 17) * 16,
        0.017,
        0.55,
        0.017,
        0,
        a,
        0.13,
      );
    }
  for (let k of allPools) {
    k.pool.visible = k.pool.count > 0;
    k.pool.instanceMatrix.needsUpdate = true;
  }
  sky.position.copy(camera.position);
  ocean.position.set(camera.position.x, 0, camera.position.z);
  renderer.render(scene, camera);
}
