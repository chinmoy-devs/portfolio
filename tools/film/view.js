// The view from the window of the room: a town with trees, under a sky with clouds. It is seen once, by day
// and by night, and hangs behind the window as a picture (view.mjs). The light is added up from many suns and
// many bits of sky, each with its shadow, and the eye moves a little every time: that makes soft shadows and
// a lens that is sharp in the distance and soft close by.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const q = new URLSearchParams(location.search);
const [W, H] = [+q.get('w'), +q.get('h')];
const NIGHT = q.get('night') === '1';
const TAU = Math.PI * 2;
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const between = (a, b) => a + (b - a) * rnd();
const pick = (list) => list[Math.floor(rnd() * list.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
document.body.append(renderer.domElement);

const EYE = V(0, 24, 0);
const camera = new THREE.PerspectiveCamera(33, W / H, 1, 6000);
const LOW = 0.1; // how far the horizon is under the middle, as a part of the height
camera.position.copy(EYE);
const SUN = V(-0.62, 0.62, 0.42).normalize();
const MOON = V(0.35, 0.6, 0.35).normalize();

/* ---------- What is in it ---------- */
const scene = new THREE.Scene();
const haze = { value: NIGHT ? new THREE.Color(0.030, 0.043, 0.085) : new THREE.Color(0.5, 0.64, 0.84) };
const thick = NIGHT ? 0.001 : 0.00085;
const shaded = (options) => {
  const m = new THREE.MeshLambertMaterial(options);
  m.onBeforeCompile = (s) => {
    s.uniforms.haze = haze;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 far; void main() {').replace('#include <project_vertex>', '#include <project_vertex>\nfar = mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'varying vec3 far; uniform vec3 haze; void main() {')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n float h = 1. - exp(-pow(length(far) * ${thick}, 1.25)); gl_FragColor = vec4(mix(gl_FragColor.rgb, haze, h), 1.);`);
  };
  return m;
};
const canvas = (w, h, draw) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const LAMP = ['#ffc878', '#ffb45c', '#ffdca0', '#fff0d0', '#cfe4ff'];

/** A front of 8 windows by 8 floors. One floor is 3.2 m, one window 3 m. */
const front = (wall, kind) => {
  const S = 128;
  const lights = document.createElement('canvas');
  lights.width = lights.height = S * 8;
  const y = lights.getContext('2d');
  y.fillStyle = '#000';
  y.fillRect(0, 0, S * 8, S * 8);
  const map = canvas(S * 8, S * 8, (x, w, h) => {
    x.fillStyle = wall;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.05})`;
      x.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 50, 2 + rnd() * 22);
    }
    // Rain leaves its marks under every floor
    for (let i = 0; i < 160; i++) {
      const [a, b, l] = [rnd() * w, Math.floor(rnd() * 8) * S, 20 + rnd() * 90];
      const g = x.createLinearGradient(0, b, 0, b + l);
      g.addColorStop(0, `rgba(40,36,30,${0.05 + rnd() * 0.13})`);
      g.addColorStop(1, 'rgba(40,36,30,0)');
      x.fillStyle = g;
      x.fillRect(a, b, 2 + rnd() * 7, l);
    }
    for (let j = 0; j < 8; j++) {
      if (kind !== 'glass') {
        x.fillStyle = 'rgba(0,0,0,.22)';
        x.fillRect(0, j * S + 8, w, 5);
        x.fillStyle = 'rgba(255,255,255,.28)';
        x.fillRect(0, j * S, w, 8);
      }
      for (let i = 0; i < 8; i++) {
        const [a, b, c, d] = kind === 'glass' ? [4, 14, S - 8, S - 22] : kind === 'wide' ? [12, 34, S - 24, 66] : [32, 30, 64, 76];
        const [px, py] = [i * S + a, j * S + b];
        x.fillStyle = 'rgba(0,0,0,.35)';
        x.fillRect(px - 3, py - 3, c + 6, d + 6);
        const g = x.createLinearGradient(px, py, px + c * 0.4, py + d);
        const base = 26 + rnd() * 34;
        g.addColorStop(0, `rgb(${base + 40},${base + 58},${base + 76})`);
        g.addColorStop(1, `rgb(${base},${base + 9},${base + 16})`);
        x.fillStyle = g;
        x.fillRect(px, py, c, d);
        const curtain = rnd();
        if (curtain < 0.45 && kind !== 'glass') {
          x.fillStyle = `rgba(${pick(['226,216,196', '190,184,176', '168,120,96', '150,170,180'])},.75)`;
          const part = 0.2 + rnd() * 0.3;
          x.fillRect(px, py, c * part, d);
          if (rnd() < 0.6) x.fillRect(px + c * (1 - part), py, c * part, d);
        }
        x.fillStyle = kind === 'glass' ? 'rgba(20,24,30,.8)' : 'rgba(236,234,228,.9)';
        for (const k of kind === 'wide' ? [0.33, 0.66] : [0.5]) x.fillRect(px + c * k - 2, py, 4, d);
        if (kind !== 'glass') {
          x.fillStyle = 'rgba(255,255,255,.35)';
          x.fillRect(px - 5, py + d + 2, c + 10, 5);
          // Air conditioners
          if (rnd() < 0.2) {
            x.fillStyle = '#d9d8d2';
            x.fillRect(px + c * 0.2, py + d + 6, 34, 16);
            x.fillStyle = '#8c8d8b';
            x.fillRect(px + c * 0.2 + 5, py + d + 9, 12, 10);
          }
        }
        if (rnd() < (kind === 'glass' ? 0.2 : 0.36)) {
          y.globalAlpha = 0.12 + rnd() ** 1.6 * 0.88;
          y.fillStyle = pick(LAMP);
          y.fillRect(px, py, c, d);
          y.globalAlpha = 0.35;
          y.fillStyle = '#000';
          for (const k of [0.5]) y.fillRect(px + c * k - 2, py, 4, d);
          if (rnd() < 0.5) y.fillRect(px, py, c * rnd() * 0.6, d);
          y.globalAlpha = 1;
        }
      }
    }
  });
  const glow = new THREE.CanvasTexture(lights);
  glow.wrapS = glow.wrapT = THREE.RepeatWrapping;
  glow.colorSpace = THREE.SRGBColorSpace;
  glow.anisotropy = 8;
  return shaded({ map, emissive: NIGHT ? '#ffffff' : '#000000', emissiveMap: glow, emissiveIntensity: 1.5 });
};
const FRONTS = [
  ['#d8cbb4', 'plain'], ['#c4a07e', 'plain'], ['#b9674c', 'plain'], ['#e6e2d8', 'wide'], ['#cfd3d3', 'wide'], ['#dfc79c', 'wide'], ['#8fa3b0', 'glass'], ['#a9b6bd', 'glass'],
].map(([c, k]) => front(c, k));
const roof = shaded({ color: '#a8a096' });
const pale = shaded({ color: '#ddd8cd' });
const dark = shaded({ color: '#4a4d50' });
const tank = shaded({ color: '#24282c' });
const rail = shaded({ color: '#7d8488' });

const heaps = new Map();
const add = (material, geometry) => {
  geometry = geometry.index ? geometry.toNonIndexed() : geometry;
  for (const k of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geometry.deleteAttribute(k);
  (heaps.get(material) ?? heaps.set(material, []).get(material)).push(geometry);
};
const block = (material, w, h, d, x, y, z, turn = 0, at = null) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y + h / 2, z);
  if (at) (g.rotateY(turn), g.translate(...at));
  add(material, g);
};
/** A building of `n` floors, with its roof things. The front texture is laid on in metres. */
const building = (x, z, w, d, n, turn, near) => {
  const kind = Math.floor(rnd() * (near ? 6 : 8));
  const wall = FRONTS[kind];
  const h = n * 3.2;
  const at = [x, 0, z];
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const [su, sv] = [Math.floor(rnd() * 8) / 8, Math.floor(rnd() * 8) / 8];
  for (let i = 0; i < uv.count; i++) {
    const side = Math.floor(i / 4);
    const long = side < 2 ? d : w;
    uv.setXY(i, su + (uv.getX(i) * Math.max(1, Math.round(long / 3))) / 8, sv + (uv.getY(i) * n) / 8);
  }
  g.translate(0, h / 2, 0);
  g.rotateY(turn);
  g.translate(...at);
  add(wall, g);
  const on = (m, a, b, c, px, py, pz) => block(m, a, b, c, px, py, pz, turn, at);
  on(roof, w - 0.3, 0.1, d - 0.3, 0, h, 0);
  for (const k of [-1, 1]) {
    on(pale, w + 0.3, 1, 0.25, 0, h, (k * d) / 2);
    on(pale, 0.25, 1, d + 0.3, (k * w) / 2, h, 0);
  }
  on(pale, 4.5, 3, 5, between(-w / 4, w / 4), h, between(-d / 5, d / 5));
  for (let i = 0; i < 2 + rnd() * 3; i++) {
    const c = new THREE.CylinderGeometry(0.9, 0.9, 1.8, 14);
    c.translate(between(-w / 2.6, w / 2.6), h + 1.5, between(-d / 2.6, d / 2.6));
    c.rotateY(turn);
    c.translate(...at);
    add(rnd() < 0.6 ? tank : pale, c);
  }
  if (rnd() < 0.6) on(dark, 0.09, between(3, 8), 0.09, between(-w / 3, w / 3), h, between(-d / 3, d / 3));
  if (!near) return;
  // Balconies with a rail
  const bays = Math.round(w / 3);
  const out = [];
  for (let i = 0; i < bays; i++) if (rnd() < 0.42) out.push(i);
  for (let j = 1; j < n; j++)
    for (const i of out) {
      const px = -w / 2 + (i + 0.5) * (w / bays);
      on(pale, 2.9, 0.16, 1.5, px, j * 3.2 - 0.1, d / 2 + 0.75);
      on(rail, 2.9, 0.07, 0.07, px, j * 3.2 + 1, d / 2 + 1.45);
      for (let k = 0; k < 9; k++) on(rail, 0.04, 1, 0.04, px - 1.4 + k * 0.35, j * 3.2, d / 2 + 1.45);
      if (rnd() < 0.5) on(pick(PLANTS), 0.7, 0.8, 0.5, px + between(-1, 1), j * 3.2, d / 2 + 1.1);
    }
};

/* Trees: a trunk and thousands of leaves in clumps */
const leafOf = (c) => {
  const m = shaded({ color: c, side: THREE.DoubleSide });
  return m;
};
const PLANTS = ['#4c6b2c', '#5d7d34', '#3f5f2b', '#6f8a3c', '#48682f'].map(leafOf);
const bark = shaded({ color: '#5a4a3a' });
const tree = (x, z, tall, wide) => {
  const m = pick(PLANTS);
  const trunk = new THREE.CylinderGeometry(tall * 0.014, tall * 0.028, tall * 0.6, 7);
  trunk.translate(x, tall * 0.3, z);
  add(bark, trunk);
  const far = -z;
  const count = far < 90 ? 5200 : far < 180 ? 2200 : far < 330 ? 800 : 260;
  const leaf = (far < 90 ? 0.34 : far < 180 ? 0.55 : far < 330 ? 0.95 : 1.8) * (tall / 13);
  const clumps = Array.from({ length: 16 }, () => {
    const [a, b] = [rnd() * TAU, Math.sqrt(rnd())];
    const y = between(0.38, 0.88);
    const reach = Math.sin(Math.min(1, (1.02 - y) / 0.62) * 1.9) * 0.5;
    return [Math.cos(a) * b * reach * wide, y * tall, Math.sin(a) * b * reach * wide, between(0.15, 0.25) * wide];
  });
  const [p, n, uv] = [[], [], []];
  const [e, f, g, c] = [V(), V(), V(), V()];
  for (let i = 0; i < count; i++) {
    const [cx, cy, cz, r] = clumps[i % clumps.length];
    e.set(rnd() - 0.5, rnd() - 0.42, rnd() - 0.5).normalize();
    c.set(x + cx, cy, z + cz).addScaledVector(e, r * (0.72 + 0.32 * rnd()));
    // The leaf looks more or less outwards
    const face = e.clone().add(V(rnd() - 0.5, rnd() - 0.3, rnd() - 0.5)).normalize();
    f.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(face).normalize().multiplyScalar(leaf * between(0.6, 1.2));
    g.copy(f).cross(face).multiplyScalar(0.55);
    p.push(c.x - f.x, c.y - f.y, c.z - f.z, c.x + g.x, c.y + g.y, c.z + g.z, c.x + f.x, c.y + f.y, c.z + f.z);
    p.push(c.x - f.x, c.y - f.y, c.z - f.z, c.x + f.x, c.y + f.y, c.z + f.z, c.x - g.x, c.y - g.y, c.z - g.z);
    for (let k = 0; k < 6; k++) (n.push(face.x, face.y, face.z), uv.push(0, 0));
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  add(m, o);
};

const ground = shaded({ color: '#5f7142' });
const street = shaded({ color: '#4b4d50' });
const lampPost = [];
block(ground, 5000, 0.2, 5000, 0, -0.2, -2400);
block(street, 5000, 0.05, 11, 0, 0, -118);
block(pale, 5000, 0.16, 2.5, 0, 0, -110.5);
block(pale, 5000, 0.16, 2.5, 0, 0, -125.5);
for (let i = 0; i < 40; i++) block(pale, 3, 0.07, 0.16, -160 + i * 8, 0, -118);
block(street, 9, 0.05, 500, 27, 0, -375, 0);
// Cars
for (let i = 0; i < 11; i++) {
  const m = shaded({ color: pick(['#b8322a', '#e9e9e6', '#22262b', '#2f5f93', '#c9ccce', '#e9e9e6']) });
  const [x, z] = [-62 + i * 12 + between(-3, 3), i % 2 ? -115.4 : -120.6];
  block(m, 4.3, 0.75, 1.8, x, 0.35, z);
  block(dark, 2.4, 0.62, 1.6, x - 0.1, 1.1, z);
}
// A park in front, houses behind it, higher ones further away
for (let i = 0; i < 26; i++) tree(between(-44, 44), between(-102, -62), between(9, 16), between(8, 13));
for (let i = 0; i < 26; i++) tree(-74 + i * 6 + between(-1.5, 1.5), -129, between(7, 11), between(5, 8));
let x = -96;
while (x < 100) {
  const w = Math.round(between(4, 7)) * 3;
  if (Math.abs(x + w / 2 - 27) > w / 2 + 5) building(x + w / 2, -146 - rnd() * 4, w, 15, Math.round(between(4, 9)), 0, true);
  x += w + between(0.6, 5);
}
for (let row = 0; row < 6; row++) {
  const z = -190 - row * 46;
  let a = -120 - row * 26;
  while (a < 130 + row * 26) {
    const w = Math.round(between(4, 9)) * 3;
    if (Math.abs(a + w / 2 - 27) > w / 2 + 5) building(a + w / 2, z - between(0, 14), w, between(14, 22), Math.round(between(4, 8) + row * between(0.2, 1.4)), between(-0.05, 0.05), false);
    if (rnd() < 0.7) tree(a + w + 3, z + 14, between(8, 14), between(7, 10));
    a += w + between(2, 11);
  }
}
for (let i = 0; i < 150; i++) {
  const z = -between(520, 2100);
  const wide = 420 + -z * 0.36;
  const hub = Math.exp(-(((-z - 1100) / 600) ** 2)) * Math.exp(-((((i * 73) % 100) / 50 - 1.35) ** 2) * 2.4);
  building(((((i * 73) % 100) / 50 - 1) * wide) / 1.3 + between(-20, 20), z, between(20, 44), between(20, 34), Math.round(between(7, 15) + hub * between(10, 38)), between(-0.4, 0.4), false);
}
for (let i = 0; i < 130; i++) tree(between(-330, 330), -between(470, 900), between(10, 17), between(10, 18));

// Lamps in the street and behind the trees
if (NIGHT) {
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.6, 2.4) });
  const warm = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.15, 'rgba(255,255,255,.5)');
    g.addColorStop(0.45, 'rgba(255,255,255,.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const pool = new THREE.MeshBasicMaterial({ map: warm, color: new THREE.Color(0.5, 0.27, 0.09), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = pool.clone();
  halo.color.multiplyScalar(0.28);
  const lampAt = (px, py, pz, r, ring) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bulb);
    s.position.set(px, py, pz);
    lampPost.push(s);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(ring, ring), pool);
    g.position.set(px, 0.25, pz);
    g.rotation.x = -Math.PI / 2;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ring * 0.7, ring * 0.7), pool);
    w.position.set(px, py - 1, pz + 0.5);
    w.material = halo;
    lampPost.push(g, w);
  };
  for (let i = 0; i < 13; i++) lampAt(-72 + i * 12, 7, -111, 0.24, 17);
  for (let i = 0; i < 14; i++) lampAt(i % 2 ? 21.5 : 32.5, 7, -140 - i * 24, 0.3, 17);
  for (let i = 0; i < 9; i++) lampAt(between(-36, 36), 4, -between(68, 100), 0.17, 10);
  for (let i = 0; i < 60; i++) lampAt(between(-220, 220), 7, -between(200, 800), 0.55, 18);
  scene.add(...lampPost);
}
for (const [material, list] of heaps) {
  const o = new THREE.Mesh(mergeGeometries(list), material);
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
}
// A far tree or house may be cut off by the edge of the map of shadows, nobody sees that
const sun = new THREE.DirectionalLight('#ffffff', 1);
const dome = new THREE.DirectionalLight('#ffffff', 1);
for (const l of [sun, dome]) {
  l.castShadow = true;
  l.shadow.mapSize.set(4096, 4096);
  Object.assign(l.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 1, far: 1600 });
  l.shadow.bias = -0.0006;
  l.shadow.normalBias = 0.12;
  l.target.position.set(0, 0, -230);
  scene.add(l, l.target);
}
const bounce = new THREE.HemisphereLight('#000000', '#7a705c', NIGHT ? 0.03 : 0.75);
scene.add(bounce);

/* ---------- Adding up ---------- */
const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace });
const sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const page = new THREE.Scene().add(sheet);
const FULL = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const adder = new THREE.ShaderMaterial({ uniforms: { map: { value: target.texture } }, vertexShader: FULL, fragmentShader: 'varying vec2 at; uniform sampler2D map; void main() { vec4 c = texture2D(map, at); gl_FragColor = vec4(min(c.rgb, vec3(14.)) * c.a, c.a); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
const GRADE = `vec3 grade(vec3 c) { c *= ${NIGHT ? '1.5' : '0.86'}; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }`;
const shower = new THREE.ShaderMaterial({ uniforms: { map: { value: sum.texture } }, vertexShader: FULL, fragmentShader: `varying vec2 at; uniform sampler2D map; ${GRADE} uniform float count; void main() { vec4 c = texture2D(map, at); gl_FragColor = c.a > 0. ? vec4(grade(c.rgb / c.a), c.a / count) : vec4(0.); }`, blending: THREE.NoBlending, depthTest: false, depthWrite: false });
shower.uniforms.count = { value: 1 };
const drawSheet = (material, to) => {
  sheet.material = material;
  renderer.setRenderTarget(to);
  renderer.render(page, flat);
};
const halton = (i, b) => {
  let [f, r] = [1, 0];
  for (; i > 0; i = Math.floor(i / b)) (f /= b, (r += f * (i % b)));
  return r;
};
let done = 0;
/** Adds `n` looks at the town. */
window.town = async (n) => {
  renderer.autoClear = false;
  if (!done) (renderer.setRenderTarget(sum), renderer.setClearColor(0, 0), renderer.clear());
  for (let k = 0; k < n; k++) {
    const i = ++done;
    const [a, b] = [halton(i, 2), halton(i, 3)];
    const main = NIGHT ? MOON : SUN;
    sun.color.set(NIGHT ? '#8fb0ff' : '#ffe9cc');
    sun.intensity = NIGHT ? 0.2 : 5.6;
    const spread = NIGHT ? 0.05 : 0.012;
    sun.position.copy(sun.target.position).addScaledVector(main.clone().add(V((a - 0.5) * spread, (b - 0.5) * spread, (halton(i, 5) - 0.5) * spread)).normalize(), 700);
    // One bit of the sky
    const up = halton(i, 7) * 0.96 + 0.04;
    const round = halton(i, 11) * TAU;
    const flatly = Math.sqrt(1 - up * up);
    dome.position.copy(dome.target.position).add(V(Math.cos(round) * flatly, up, Math.sin(round) * flatly).multiplyScalar(700));
    dome.color.set(NIGHT ? '#4c6cb8' : '#9cc3ff').lerp(new THREE.Color(NIGHT ? '#6a6a8c' : '#e6eefc'), 1 - up);
    dome.intensity = NIGHT ? 0.2 : 2.3;
    // The lens: sharp at 190 m
    const [r, t] = [Math.sqrt(halton(i, 13)) * 0.34, halton(i, 17) * TAU];
    const [ex, ey] = [Math.cos(t) * r, Math.sin(t) * r];
    camera.position.set(EYE.x + ex, EYE.y + ey, EYE.z);
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const high = 2 * Math.tan((camera.fov * Math.PI) / 360);
    camera.setViewOffset(W, H, (ex / 190 / (high * camera.aspect)) * W * -1 + a - 0.5, (ey / 190 / high) * H - LOW * H + b - 0.5, W, H);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    drawSheet(adder, sum);
    if (k % 4 === 3) (renderer.getContext().finish(), await new Promise((go) => setTimeout(go)));
  }
  return done;
};
/** The picture as text, without the losses of see-through pixels. */
const read = (out) => {
  const data = new Uint8Array(W * H * 4);
  renderer.readRenderTargetPixels(out, 0, 0, W, H, data);
  let text = '';
  for (let i = 0; i < data.length; i += 24576) text += btoa(String.fromCharCode(...data.subarray(i, i + 24576)));
  return text;
};
window.townPicture = () => {
  shower.uniforms.count.value = done;
  const out = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
  drawSheet(shower, out);
  return read(out);
};

/* ---------- The sky ---------- */
const skyMaterial = new THREE.ShaderMaterial({
  uniforms: { size: { value: new THREE.Vector2(W, H) }, lean: { value: Math.tan((camera.fov * Math.PI) / 360) }, sunAt: { value: NIGHT ? MOON : SUN } },
  vertexShader: FULL,
  fragmentShader: `
  varying vec2 at; uniform vec2 size; uniform float lean; uniform vec3 sunAt;
  float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  const mat3 R = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
  float fbm(vec3 p, int n) { float s = 0., a = .5; for (int i = 0; i < 7; i++) { if (i >= n) break; s += a * noise(p); p = R * p * 2.03 + 11.3; a *= .5; } return s; }
  const float LOW = 1000., HIGH = 2100.;
  float open = 1.;
  float cloud(vec3 p, int n) {
    float h = (p.y - LOW) / (HIGH - LOW);
    if (h < 0. || h > 1.) return 0.;
    // Where clouds are: flat below, round heaps above
    float cover = smoothstep(${NIGHT ? '.50, .74' : '.52, .72'}, fbm(vec3(p.x, 0., p.z) * .00062 + vec3(${NIGHT ? '31.7, 0., 4.' : '9.2, 0., 3.4'}), 3) + .06);
    cover *= open;
    float shape = cover * smoothstep(0., .1, h) * smoothstep(1., .25, h / max(.12, cover));
    if (shape <= 0.) return 0.;
    float d = shape - (1. - fbm(p * .0032, n)) * 1.02 + .13;
    return clamp(d * 2.6, 0., 1.);
  }
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  ${GRADE}
  void main() {
    vec2 p = (at * 2. - 1.); p.y -= ${(-LOW * 2).toFixed(3)};
    vec3 dir = normalize(vec3(p.x * lean * size.x / size.y, p.y * lean, -1.));
    float up = max(dir.y, 0.);
    ${NIGHT
      ? 'vec3 blue = mix(vec3(.062, .085, .16), vec3(.010, .020, .062), pow(min(1., up * 2.4), .55)); blue += vec3(.10, .055, .028) * exp(-up * 16.); vec3 light = vec3(.20, .255, .40); vec3 fill = vec3(.014, .022, .052);'
      : 'vec3 blue = mix(vec3(.52, .68, .88), vec3(.07, .205, .56), pow(min(1., up * 2.3), .6)); vec3 light = vec3(3.1, 2.85, 2.5); vec3 fill = vec3(.36, .47, .68);'}
    ${NIGHT ? 'vec2 g = floor(at * size / 3.2); float s = hash(vec3(g, 3.)); vec2 in3 = fract(at * size / 3.2) - .5; blue += vec3(.8, .88, 1.) * smoothstep(.9982, 1., s) * exp(-dot(in3, in3) * 14.) * 1.1 * smoothstep(.05, .3, up);' : ''}
    ${NIGHT ? '// No cloud in front of the moon, which the room hangs up itself\n open = smoothstep(.09, .24, length((at - vec2(.754, .76)) * vec2(1.1, 1.)));' : ''}
    float through = 1.; vec3 sum = vec3(0.); float far = 0., weight = 0.;
    if (dir.y > .02) {
      float a = LOW / dir.y, b = min(HIGH / dir.y, 26000.);
      const int N = 110;
      float step = (b - a) / float(N);
      float t = a + step * grain(gl_FragCoord.xy);
      float toward = dot(dir, sunAt);
      float phase = mix(.72, 1.5, pow(max(toward, 0.), 6.));
      for (int i = 0; i < N; i++) {
        vec3 q = dir * t;
        float d = cloud(q, 6);
        if (d > .004) {
          float shade = 0., l = 45.;
          for (int k = 0; k < 6; k++) { q += sunAt * l; shade += cloud(q, 4) * l; l *= 1.55; }
          float h = clamp((dir.y * t - LOW) / (HIGH - LOW), 0., 1.);
          // Light that went through a lot of cloud still comes out, softer
          float lit = exp(-shade * .0052) * .72 + exp(-shade * .0012) * .28;
          vec3 c = light * lit * phase * (1. - exp(-d * 5.) * .45) + fill * (.55 + h * .8);
          float gone = 1. - exp(-d * step * .0085);
          sum += through * gone * c; far += through * gone * t; weight += through * gone;
          through *= 1. - gone;
          if (through < .012) break;
        }
        t += step;
      }
    }
    vec3 c = sum;
    if (weight > 0.) { float h = 1. - exp(-far / weight * .000052); c = mix(c, blue * weight, h); }
    c += blue * through;
    gl_FragColor = vec4(grade(c), 1.);
  }`,
  depthTest: false,
  depthWrite: false,
});
/** In strips: one long picture would be too much at once. */
window.skyPicture = async () => {
  const out = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
  sheet.material = skyMaterial;
  renderer.autoClear = false;
  out.scissorTest = true;
  const S = 48;
  for (let y = 0; y < H; y += S)
    for (let x0 = 0; x0 < W; x0 += W / 4) {
      out.scissor.set(x0, y, W / 4, S);
      renderer.setRenderTarget(out);
      renderer.render(page, flat);
      renderer.getContext().finish();
      await new Promise((go) => setTimeout(go));
    }
  return read(out);
};
window.ready = true;
