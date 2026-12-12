import * as T from './three.mjs';
const { PI, sin, cos, abs, max, min } = Math,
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
scene.fog = new T.FogExp2(0xffe7b4, 0.008);
const hemi = new T.HemisphereLight(0xfff3de, 0x73a7ac, 1.7),
  sun = new T.DirectionalLight(0xffdfac, 2.2);
sun.position.set(-40, 55, 20);
scene.add(hemi, sun);
function size() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, 1450 / innerHeight));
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
const U = {
  time: { value: 0 },
  night: { value: 0 },
  storm: { value: 0 },
  sunDir: { value: vec(-0.4, 0.17, -1).normalize() },
  boat: { value: vec() },
  forward: { value: vec() },
  speed: { value: 0 },
};
const shared = `
 uniform float time,night,storm,speed;
 uniform vec3 sunDir,boat,forward;
 varying vec3 pos;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 k=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(k),hash(k+vec2(1.,0.)),u.x),mix(hash(k+vec2(0.,1.)),hash(k+1.),u.x),u.y);}
 float wave(vec2 p){return .26*sin(dot(p,vec2(.41,.28))+time*1.5)+.15*sin(dot(p,vec2(-.68,.67))+time*1.9)+.08*sin(p.x*1.45+time*2.1);}
`;
const sky = mesh(
  scene,
  new T.SphereGeometry(480, 32, 18),
  new T.ShaderMaterial({
    uniforms: U,
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      shared + `void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
    fragmentShader:
      shared +
      `
 void main(){
 vec3 d=normalize(pos);
 float y=max(.001,d.y),s=max(0.,dot(d,sunDir));
 vec3 top=mix(vec3(.035,.37,.58),vec3(.028,.038,.15),night);
 vec3 edge=mix(vec3(1.,.79,.55),vec3(.49,.31,.58),night);
 vec3 c=mix(edge,top,smoothstep(.0,.32,y));
 c+=vec3(1.,.57,.18)*(pow(s,13.)*.43+pow(s,130.)*.4)*(1.-night);
 vec2 p=d.xz/(y+.06)*1.1+vec2(time*.024,0.);
 float n=noise(p)+.48*noise(p*2.6)+.19*noise(p*6.);
 vec3 cloud=mix(vec3(.92,.58,.5),vec3(1.,.96,.8),smoothstep(.69,1.24,n));
 c=mix(c,cloud*mix(1.,.26,night),smoothstep(.91,1.06,n)*smoothstep(.015,.135,y)*.92);
 c=mix(c,vec3(1.,1.,.84),smoothstep(.9976,.9978,s));
 c+=step(.998,hash(floor(d.xy*265.)))*night*smoothstep(.05,.4,y);
 gl_FragColor=vec4(mix(c,c*vec3(.42,.44,.65),storm),1.);
 }`,
  }),
);
sky.renderOrder = -1;
const sea = mesh(
  scene,
  new T.PlaneGeometry(540, 540, 160, 160).rotateX(-PI / 2),
  new T.ShaderMaterial({
    uniforms: U,
    side: T.DoubleSide,
    vertexShader:
      shared +
      `void main(){pos=(modelMatrix*vec4(position,1.)).xyz;pos.y=wave(pos.xz);gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:
      shared +
      `void main(){
 vec2 p=pos.xz;vec3 ray=cameraPosition-pos;float dist=length(ray);ray/=dist;
 float w=wave(p),n=noise(p*1.9+time*.44)+.5*noise(p*4.-time*.67);
 vec3 normal=normalize(vec3((w-wave(p+vec2(.16,0.)))*5.+.14*(n-.7),1.,(w-wave(p+vec2(0.,.16)))*5.+.18*(n-.7)));
 float f=pow(1.-abs(dot(ray,normal)),3.);
 vec3 blue=mix(vec3(.015,.24,.36),vec3(.03,.72,.68),smoothstep(-.6,.78,w+.29*n));
 blue=mix(blue,vec3(.09,.22,.47),night*.73);
 vec3 c=mix(blue,vec3(.62,.87,.91),f*.77);
 float sun=max(0.,dot(reflect(-ray,normal),sunDir));
 c+=vec3(1.,.77,.44)*(.46*pow(sun,22.)+1.4*smoothstep(.986,.996,sun));
 c+=.27*smoothstep(1.37,1.47,n+w);
 vec2 delta=p-boat.xz;float behind=-dot(delta,forward.xz),crossing=abs(dot(delta,vec2(forward.z,-forward.x)));
 float wake=abs(crossing-.37*behind-1.);
 float foam=1.-smoothstep(.14,.9,wake+.54*n-.24);
 foam*=smoothstep(-1.8,1.,behind)*(1.-smoothstep(3.,15.,behind))*speed;
 c*=.68+.32*smoothstep(.5,2.,length(vec2(crossing,behind*.44)));
 c=mix(c,vec3(.82,1.,.94),foam);
 c*=1.-storm*.48;
 vec3 edge=mix(vec3(1.,.79,.55),vec3(.49,.31,.58),night)*(1.-storm*.5);
 gl_FragColor=vec4(mix(c,edge,smoothstep(55.,224.,dist)),1.);
 }`,
  }),
);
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
beam(hull, [-1.87, 5.97, 0], [1.87, 5.97, 0], 0.071, wood);
beam(hull, [0, 1, 1], [0, 2, 3.6], 0.084, oak);
for (let j of [-1, 1]) {
  beam(hull, [0, 6, 0], [j, 1.35, -2.34], 0.023, wood);
  beam(hull, [1.8 * j, 6, 0], [j, 1.35, -2.34], 0.023, wood);
  cone(hull, 0.8 * j, 1.7, -2.55, 0.135, 0.4, 1, brass);
  cone(hull, 0.8 * j, 1.99, -2.55, 0.19, 0.2, 0, wood);
  box(hull, 0.68 * j, 1.38, -1.4, 0.48, 0.43, 0.5, oak);
}
box(hull, 0, 0.92, -2.77, 1.8, 0.48, 0.12, blue);
gem(hull, 0, 1, -2.87, 0.29, 0.29, 0.07, brass);
gem(hull, 0, 1.61, -1.96, 0.32, 0.47, 0.23, 0x22436a);
gem(hull, 0, 2, -1.96, 0.26, 0.26, 0.26, oak);
cone(hull, 0, 2.18, -1.96, 0.44, 0.18, 0.2, brass);
bake(hull);
function cloth(flag) {
  let geo = new T.PlaneGeometry(1, 1, 44, 44),
    a = geo.attributes.position,
    uv = geo.attributes.uv,
    colors = [];
  for (let i = 0; i < a.count; i++) {
    let u = uv.getX(i),
      v = uv.getY(i),
      l = Math.hypot(u - 0.5, v - 0.56);
    let emblem =
      (l < 0.185 && Math.hypot(u - 0.55, v - 0.614) > 0.156) || abs(u - 0.56) + abs(v - 0.59) < 0.052;
    let tint = flag
      ? brass
      : emblem || v < 0.035 || v > 0.965 || u < 0.035 || u > 0.965
        ? ivory
        : v < 0.08 || v > 0.92
          ? brass
          : red;
    colors.push(...color(tint).toArray());
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  let m = mesh(ship, geo, surface);
  m.frustumCulled = false;
  return (t) => {
    for (let i = 0; i < a.count; i++) {
      let u = uv.getX(i),
        v = uv.getY(i),
        k = sin(t * 4 + u * 6 + v * 2);
      if (flag) a.setXYZ(i, -u * 1.92, 6.9 - (1 - v) * 0.54 * (1 - u) + 0.12 * k * u, 0.23 * k * u);
      else
        a.setXYZ(
          i,
          (u - 0.5) * (3.98 - 0.48 * v),
          2.51 + 3.46 * v + 0.23 * (1 - v) * sin(PI * u),
          0.1 + 0.72 * sin(PI * v) + 0.21 * sin(PI * u) + 0.074 * k,
        );
    }
    a.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
const sail = cloth(false),
  pennant = cloth(true);
function island(site, index) {
  let r = random(site.seed),
    p = group(scene, site.x, 0, site.z),
    kind = site.kind;
  let land = group(p),
    town = kind === 'port',
    ruin = kind === 'cache',
    scale = town ? 1 : ruin ? 0.6 : 0.78;
  land.scale.setScalar(scale);
  const trees = [0x05635e, 0x2f8356, 0x9db441, 0x07545d],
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
  bake(head);
  links.push(head);
  let body = group(root);
  gem(body, 0, 0, 0, 2, 1.95, 2, base, 1);
  gem(body, 0, -0.82, 0.1, 1.76, 1.27, 1.88, ivory, 0);
  cone(body, 0, 2, 0, 0.85, 2.4, 0, fin, 4).rotation.x = -0.46;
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
const magic = group(scene),
  light = new T.MeshBasicMaterial({
    color: 0xffd775,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
for (let i = 0; i < 42; i++)
  mesh(
    magic,
    shape('spark', () => new T.IcosahedronGeometry(0.12)),
    light,
  );
const gulls = [];
for (let i = 0; i < 16; i++) {
  let bird = group(scene);
  for (let j of [-1, 1]) gem(bird, j * 0.53, 0, 0, 0.7, 0.08, 0.23, ivory);
  gulls.push(bird);
}
export function draw(S, t, mode, focus, hit = 0) {
  let title = mode === 'title',
    battle = mode === 'fight' || mode === 'victory',
    a = S.a,
    speed = S.speed;
  let flight = mode === 'sail' ? S.flight || 0 : 0;
  let night = title ? 0 : 0.5 - 0.5 * cos(S.clock * 0.044),
    storm = battle ? 0.34 : 0;
  U.time.value = t;
  U.speed.value = speed * (1 - flight);
  U.night.value = night;
  U.storm.value = storm;
  hemi.intensity = 2.03 - night * 0.84;
  sun.intensity = 2.35 - night * 1.27;
  scene.fog.color.setRGB(1, 0.66, 0.4).lerp(color(0x765284), night);
  ship.scale.setScalar(title ? 1 : 0.72);
  let boat = ship.position;
  boat.set(S.x, flight * 18 + 0.09 + 0.24 * sin(t * 1.5 + S.x * 0.41 + S.z * 0.28), S.z);
  ship.rotation.set(0.046 * sin(t * 1.8), a + PI, 0.062 * sin(t * 1.63), 'YXZ');
  sail(t);
  pennant(t);
  U.boat.value.copy(boat);
  U.forward.value.set(-sin(a), 0, -cos(a));
  let view = a + (title ? 0.48 + 0.036 * sin(t * 0.28) : 0);
  let back = title ? 18 : 17 + flight * 4;
  camera.position.set(S.x + sin(view) * back, title ? 6.1 : 9 + flight * 20, S.z + cos(view) * back);
  camera.lookAt(S.x - sin(view) * 10, title ? 5.55 : 4 + flight * 15, S.z - cos(view) * 10);
  if (battle) {
    let m = focus;
    camera.position.set(m.x + sin(t * 0.4) * 1.6, 6, m.z + 32 - hit * 2);
    camera.lookAt(m.x, innerHeight > innerWidth ? 0 : 4, m.z);
    ship.position.set(m.x - 4, 0, m.z + 17);
    ship.rotation.y = 2.32;
  }
  for (let [j, l] of lands.entries()) {
    let o = S.sites[j];
    l.visible = !battle || o === focus;
    if (o.kind === 'beast' || o.kind === 'crown') {
      let w = wyrms[o.id];
      if (o.done && flight > 0.02 && o.id < 3) {
        let side = [-1, 1, 0][S.songs.indexOf(o.id)] ?? 0;
        let ahead = side ? 14 : 32;
        w.root.visible = true;
        w.root.rotation.y = a + PI;
        w.root.position.set(
          S.x + side * 4.7 * cos(a) - ahead * sin(a),
          flight * 18 - 2.7,
          S.z - side * 4.7 * sin(a) - ahead * cos(a),
        );
        w.root.scale.setScalar(0.46);
        animateDragon(w, t * 1.46 + o.id, false, 0);
        continue;
      }
      w.root.visible = (!o.done && (!battle || o === focus)) || (mode === 'victory' && o === focus);
      if (!w.root.visible) continue;
      w.root.position.set(o.x, mode === 'victory' ? -9 : 0, o.z);
      w.root.rotation.y = battle ? 0 : Math.atan2(S.x - o.x, S.z - o.z);
      w.root.scale.setScalar(battle ? 1 : o.id === 3 ? 1.65 : 0.88);
      animateDragon(w, t + o.id, battle, hit);
    }
  }
  for (let [i, g] of gulls.entries()) {
    let q = t * 0.16 + i * 0.28;
    g.position.set(S.x + 22 * sin(q), 8 + (i % 4) + sin(i + t), S.z + 27 * cos(q));
    g.rotation.y = q + PI / 2;
    g.children[0].rotation.z = 0.5 * sin(6 * t + i);
    g.children[1].rotation.z = -g.children[0].rotation.z;
  }
  magic.visible = (battle && hit > 0) || flight > 0.02;
  if (magic.visible) {
    light.opacity = battle ? Math.min(1, hit * 2) : flight;
    for (let i = 0; i < 42; i++) {
      let m = magic.children[i],
        u = (i * 0.619 + t * 0.7) % 1,
        theta = i * 13.24 + t * 1.5;
      if (battle) {
        let radius = (1.4 - hit) * 6;
        m.position.set(focus.x + cos(theta) * radius, 7 + sin(theta) * radius, focus.z + 5 + sin(i) * 3);
        m.scale.setScalar(0.6 + hit);
      } else {
        m.position.set(
          S.x + (u * 23 - 11) * sin(a) + 4 * cos(theta) * cos(a),
          boat.y + 3 + sin(theta) * 3,
          S.z + (u * 23 - 11) * cos(a) - 4 * cos(theta) * sin(a),
        );
        m.scale.setScalar(0.7);
      }
    }
  }
  sky.position.copy(camera.position);
  sea.position.set(
    Math.round(camera.position.x / 3.375) * 3.375,
    0,
    Math.round(camera.position.z / 3.375) * 3.375,
  );
  renderer.render(scene, camera);
}
