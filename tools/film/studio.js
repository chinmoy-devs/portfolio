// A bright photo studio for the scroll films: soft daylight, contact shadows and glossy surfaces.
// The things in a scene stand still, so what every lamp can see is worked out once (`bake`) and
// each frame only looks it up. A scene calls `film` with functions of the moment t (0 to 1).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const q = new URLSearchParams(location.search);
export const SAVE = [+q.get('w'), +q.get('h')];
const OVER = +q.get('over');
export const W = Math.round(SAVE[0] * OVER);
export const H = Math.round(SAVE[1] * OVER);
export const TALL = H > W;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => {
  const k = clamp((t - a) / (b - a));
  return k * k * k * (k * (6 * k - 15) + 10);
};
let age = 0; // frames since the light was worked out as a whole
let seed = 11;
export const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.toneMapping = THREE.NoToneMapping;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

/* ---------- Lamps ---------- */
const MAP = 768;
const LAMPS = 110;
const KEYS = 44; // the first ones together are the sun, the others are the sky
const halton = (i, b) => {
  let f = 1, r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};
const light = {
  seen: { value: null },
  toLamp: { value: Array.from({ length: LAMPS }, () => V(0, 1, 0)) },
  across: { value: Array.from({ length: LAMPS }, () => V(1, 0, 0)) },
  upward: { value: Array.from({ length: LAMPS }, () => V(0, 0, 1)) },
  shine: { value: Array.from({ length: LAMPS }, () => V(1, 1, 1)) },
  middle: { value: V(0, 0, 0) },
  span: { value: 10 },
};
/** Two lamps without shadows for the night: where, which way, colour. The second shines all around. */
export const glow = {
  glowAt: { value: V(0, 0, 0) },
  glowTo: { value: V(0, -1, 0) },
  glowShine: { value: V(0, 0, 0) },
  hazeAt: { value: V(0, 0, 0) },
  hazeShine: { value: V(0, 0, 0) },
  warmAt: { value: V(0, 0, 0) },
  warmShine: { value: V(0, 0, 0) },
};
const LAMPLIGHT = `
uniform highp sampler2DArray seen; uniform vec3 toLamp[${LAMPS}]; uniform vec3 across[${LAMPS}]; uniform vec3 upward[${LAMPS}];
uniform vec3 shine[${LAMPS}]; uniform vec3 middle; uniform float span;
float reach(vec3 p, int i) {
  vec2 uv = vec2(dot(p, across[i]), dot(p, upward[i])) / (2. * span) + .5;
  if (min(uv.x, uv.y) < 0. || max(uv.x, uv.y) > 1.) return 1.;
  float z = dot(p, toLamp[i]);
  vec2 s = uv * ${MAP}. - .5; ivec2 c = ivec2(floor(s)); vec2 f = fract(s);
  vec4 d = vec4(texelFetch(seen, ivec3(clamp(c, 0, ${MAP - 1}), i), 0).r, texelFetch(seen, ivec3(clamp(c + ivec2(1, 0), 0, ${MAP - 1}), i), 0).r,
    texelFetch(seen, ivec3(clamp(c + ivec2(0, 1), 0, ${MAP - 1}), i), 0).r, texelFetch(seen, ivec3(clamp(c + 1, 0, ${MAP - 1}), i), 0).r);
  vec4 v = step(d, vec4(z + span * .0028));
  return mix(mix(v.x, v.y, f.x), mix(v.z, v.w, f.x), f.y);
}
// Light that arrives at a point, and how open the sky is there
vec4 lamplight(vec3 at, vec3 n) {
  vec3 from = at - middle + n * span * .0026;
  vec3 gathered = vec3(0.); float open = 0., most = 0.;
  for (int i = 0; i < ${LAMPS}; i++) {
    float facing = dot(n, toLamp[i]);
    if (facing <= 0.) continue;
    float free = reach(from, i);
    gathered += shine[i] * facing * free;
    if (i >= ${KEYS}) { open += facing * free; most += facing; }
  }
  return vec4(gathered, most > 0. ? open / most : .4);
}`;
// Light is worked out on a picture of half the size and kept for some frames. Where such a
// picture shows the same surface it is used, and only the rest is worked out again.
// SwiftShader runs both sides of a branch and shades hidden pixels too, so the rest is
// collected here and drawn as single points
const FIND = `
bool find(highp sampler2D litMap, highp sampler2D placeMap, vec2 s, vec3 at, vec3 n, float away, bool rough, out vec4 found) {
  ivec2 c = ivec2(floor(s)); vec2 f = fract(s); ivec2 most = textureSize(placeMap, 0) - 1;
  vec4 sum = vec4(0.); float all = 0.;
  for (int k = 0; k < 16; k++) {
    ivec2 o = ivec2(k & 3, k >> 2) - 1;
    ivec2 q = clamp(c + o, ivec2(0), most);
    vec4 place = texelFetch(placeMap, q, 0);
    vec3 there = vec3(mod(place.w, 256.), mod(floor(place.w / 256.), 256.), floor(place.w / 65536.)) / 127. - 1.;
    vec3 gap = place.xyz - at;
    float off = abs(dot(gap, n)); float far = dot(gap, gap); float same = dot(there, n);
    vec2 d = 1. - abs(vec2(o) - f);
    float w = 0.;
    if (off < away * .0015 && far < away * away * .0009 && same > .9) w = d.x > 0. && d.y > 0. ? d.x * d.y + .01 : 0.;
    // Edges: the nearest that is about the same surface, then anything that faces the same way
    if (w == 0. && off < away * .004 && far < away * away * .0009 && same > .7) w = .0005 / (.2 + dot(vec2(o) - f, vec2(o) - f));
    if (w == 0. && rough && place.w > 0. && place.x < 1e5 && same > .2) w = 1e-7 * same / (1e-4 + far / (away * away));
    sum += texelFetch(litMap, q, 0) * w; all += w;
  }
  found = all > 0. ? sum / all : vec4(.35, .37, .4, .5);
  return all > .15 && c.x >= -1 && c.y >= -1 && c.x <= most.x && c.y <= most.y;
}`;
const LOOKUP = `${FIND}
varying vec3 inWorld; uniform vec3 glowAt; uniform vec3 glowTo; uniform vec3 glowShine; uniform vec3 hazeAt; uniform vec3 hazeShine; uniform vec3 warmAt; uniform vec3 warmShine; uniform highp sampler2D halfLight; uniform highp sampler2D halfPlace;
vec4 quickLight(vec3 n) {
  vec4 found;
  find(halfLight, halfPlace, gl_FragCoord.xy * .5 - .5, inWorld, n, distance(inWorld, cameraPosition), true, found);
  return found;
}`;
const LIT = `
vec3 worldNormal = inverseTransformDirection(normal, viewMatrix);
vec4 lamps = quickLight(worldNormal);
vec3 toGlow = glowAt - inWorld; float glowFar = dot(toGlow, toGlow); toGlow /= sqrt(glowFar);
vec3 toHaze = hazeAt - inWorld; float hazeFar = dot(toHaze, toHaze); toHaze /= sqrt(hazeFar);
lamps.rgb += glowShine * max(dot(worldNormal, toGlow), 0.) * smoothstep(.35, .95, dot(-toGlow, glowTo)) / (.4 + glowFar);
vec3 toWarm = warmAt - inWorld; float warmFar = dot(toWarm, toWarm); toWarm /= sqrt(warmFar);
lamps.rgb += warmShine * (max(dot(worldNormal, toWarm), 0.) * .8 + .2) / (.7 + warmFar) * (.4 + .6 * lamps.a);
lamps.rgb += hazeShine * (max(dot(worldNormal, toHaze), 0.) * .8 + .2) / (1. + hazeFar) * (.4 + .6 * lamps.a);
reflectedLight.directDiffuse += diffuseColor.rgb * lamps.rgb;
reflectedLight.indirectDiffuse *= .35 + .65 * lamps.a;
float mirror = .2 + .8 * lamps.a;
reflectedLight.indirectSpecular *= mirror;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= mirror;
#endif
`;
const halfPicture = () => new THREE.WebGLRenderTarget(Math.ceil(W / 2), Math.ceil(H / 2), { count: 2, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
const [fresh, reused] = [halfPicture(), halfPicture()];
light.halfLight = { value: null };
light.halfPlace = { value: null };
const kept = { keptLight: { value: fresh.textures[0] }, keptPlace: { value: fresh.textures[1] }, keptView: { value: new THREE.Matrix4() } };
const FULL = 'lit = lamplight(at, m);';
const REUSE = `vec4 c = keptView * vec4(at, 1.);
  bool known = find(keptLight, keptPlace, (c.xy / c.w * .5 + .5) * vec2(textureSize(keptPlace, 0)) - .5, at, m, distance(at, cameraPosition), false, lit) && c.w > 0.;
  if (!known) lit = vec4(0., 0., 0., -1.);`;
const [halfLit, halfAgain, halfBlank] = [FULL, REUSE, ''].map((work) => {
  const { halfLight, halfPlace, ...lamps } = light;
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms: { ...lamps, ...kept },
    vertexShader: 'out vec3 at; out vec3 n; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; n = (vec4(normalMatrix * normal, 0.) * viewMatrix).xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; precision highp int; in vec3 at; in vec3 n; layout(location = 0) out vec4 lit; layout(location = 1) out vec4 place;
      uniform highp sampler2D keptLight; uniform highp sampler2D keptPlace; uniform mat4 keptView;
      ${work === FULL ? LAMPLIGHT : work ? FIND : ''}
      void main() { ${work ? `vec3 m = normalize(gl_FrontFacing ? n : -n); vec3 b = floor(m * 127. + 127.5); ${work} place = vec4(at, b.x + b.y * 256. + b.z * 65536.);` : 'lit = vec4(0.); place = vec4(1e6);'} }`,
  });
});
const pointLit = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  depthTest: false,
  depthWrite: false,
  uniforms: (({ halfLight, halfPlace, ...lamps }) => lamps)(light),
  vertexShader: 'in vec4 where; in vec2 pixel; out vec4 spot; void main() { spot = where; gl_PointSize = 1.; gl_Position = vec4(pixel, 0., 1.); }',
  fragmentShader: `precision highp float; precision highp int; in vec4 spot; layout(location = 0) out vec4 lit; layout(location = 1) out vec4 place; ${LAMPLIGHT}
    void main() {
      vec3 m = normalize(vec3(mod(spot.w, 256.), mod(floor(spot.w / 256.), 256.), floor(spot.w / 65536.)) / 127. - 1.);
      lit = lamplight(spot.xyz, m); place = spot;
    }`,
});
const [tw, th] = [fresh.width, fresh.height];
const [knownLight, knownPlace] = [new Float32Array(tw * th * 4), new Float32Array(tw * th * 4)];
/** Works out the light of the pixels that the kept picture did not have. */
const fillIn = () => {
  renderer.readRenderTargetPixels(reused, 0, 0, tw, th, knownLight, undefined, 0);
  const missing = [];
  for (let i = 0; i < tw * th; i++) if (knownLight[i * 4 + 3] < 0) missing.push(i);
  if (!missing.length) return;
  renderer.readRenderTargetPixels(reused, 0, 0, tw, th, knownPlace, undefined, 1);
  const where = new Float32Array(missing.length * 4);
  const pixel = new Float32Array(missing.length * 2);
  missing.forEach((i, k) => {
    where.set(knownPlace.subarray(i * 4, i * 4 + 4), k * 4);
    pixel.set([((i % tw) + 0.5) / tw * 2 - 1, (Math.floor(i / tw) + 0.5) / th * 2 - 1], k * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('where', new THREE.BufferAttribute(where, 4));
  g.setAttribute('pixel', new THREE.BufferAttribute(pixel, 2));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(missing.length * 3), 3));
  const points = new THREE.Points(g, pointLit);
  points.frustumCulled = false;
  const only = new THREE.Scene();
  only.add(points);
  renderer.render(only, camera);
  g.dispose();
  // Too much is new: start again from a whole picture
  if (missing.length > tw * th * 0.05) age = 0;
};
/** Draws the half-size light for where the camera is now. */
const gather = () => {
  const again = age > 0;
  age = (age + 1) % 9;
  const target = again ? reused : fresh;
  light.halfLight.value = target.textures[0];
  light.halfPlace.value = target.textures[1];
  if (!again) kept.keptView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const things = [];
  scene.traverseVisible((o) => o.isMesh && things.push([o, o.material]));
  const [back, fog] = [scene.background, scene.fog];
  scene.background = scene.fog = null;
  const dress = (lit) => {
    for (const [o, m] of things) {
      if (m.alphaTest > 0 || m.transparent) o.visible = false;
      else o.material = m.isMeshPhysicalMaterial ? lit : halfBlank;
    }
    renderer.render(scene, camera);
  };
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.autoClear = false;
  dress(again ? halfAgain : halfLit);
  if (again) fillIn();
  renderer.autoClear = true;
  for (const [o, material] of things) Object.assign(o, { material, visible: true });
  Object.assign(scene, { background: back, fog });
};
export const mat = (color, more = {}) => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...more });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light, glow);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 inWorld;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
        inWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
        #else
        inWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LOOKUP}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIT}`);
  };
  return m;
};

const farness = (map) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { toLamp: { value: V(0, 1, 0) }, middle: light.middle, map: { value: map } },
    vertexShader: 'varying vec3 p; varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; at = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 p; varying vec2 at; uniform vec3 toLamp; uniform vec3 middle; uniform sampler2D map; void main() { ${map ? 'if (texture2D(map, at).a < .5) discard;' : ''} gl_FragColor = vec4(dot(p - middle, toLamp)); }`,
  });

let baked;
const cuts = new Map();
const plainFar = farness(null);
/** Looks at the scene from every lamp. `span` is half the size of the lit area around `middle`. */
export function bake({ sun, middle, span, sunPower = 3.1, skyPower = 1.5 }) {
  light.middle.value.copy(middle);
  light.span.value = span;
  baked ??= new THREE.WebGLArrayRenderTarget(MAP, MAP, LAMPS, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const target = baked;
  light.seen.value = target.texture;
  age = 0;
  const eye = new THREE.OrthographicCamera(-span, span, span, -span, 0.1, span * 8);
  const kept = [];
  scene.updateMatrixWorld();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    kept.push([o, o.material, o.visible]);
    let cut = plainFar;
    if (o.material.alphaTest > 0) {
      cut = cuts.get(o.material.map) ?? farness(o.material.map);
      cuts.set(o.material.map, cut);
    }
    o.visible = o.visible && !o.userData.noShadow;
    o.material = cut;
  });
  const back = scene.background;
  const fog = scene.fog;
  scene.background = null;
  scene.fog = null;
  const s = sun.clone().normalize();
  const right = V(-s.z, 0, s.x).normalize();
  const old = renderer.getClearColor(new THREE.Color());
  renderer.setClearColor(new THREE.Color(-1e4, -1e4, -1e4), 1);
  for (let i = 0; i < LAMPS; i++) {
    const key = i < KEYS;
    const a = halton(i + 1, 2) * Math.PI * 2;
    const r = Math.sqrt(halton(i + 1, 3));
    const d = V(0, 1, 0);
    if (key) d.copy(s).addScaledVector(right, Math.cos(a) * r * 0.11).addScaledVector(V(0, 1, 0), Math.sin(a) * r * 0.1).normalize();
    else {
      const y = 0.1 + 0.9 * halton(i + 1, 5);
      const c = Math.sqrt(1 - y * y);
      d.set(Math.cos(a) * c, y, Math.sin(a) * c);
    }
    eye.position.copy(middle).addScaledVector(d, span * 4);
    eye.up.set(0, Math.abs(d.y) > 0.98 ? 0 : 1, Math.abs(d.y) > 0.98 ? 1 : 0);
    eye.lookAt(middle);
    eye.updateMatrixWorld();
    light.toLamp.value[i].copy(d);
    light.across.value[i].setFromMatrixColumn(eye.matrixWorld, 0);
    light.upward.value[i].setFromMatrixColumn(eye.matrixWorld, 1);
    const colour = new THREE.Color(key ? '#fff3e2' : '#dcecff').multiplyScalar(key ? (sunPower * 0.2) / KEYS : (skyPower * 0.27) / (LAMPS - KEYS));
    light.shine.value[i].set(colour.r, colour.g, colour.b);
    for (const [o] of kept) o.material.uniforms.toLamp.value.copy(d);
    renderer.setRenderTarget(target, i);
    renderer.clear();
    renderer.render(scene, eye);
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(old, 1);
  scene.background = back;
  scene.fog = fog;
  for (const [o, material, visible] of kept) Object.assign(o, { material, visible });
}

/* ---------- Things ---------- */
export const image = async (src) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  return i;
};
export const texture = (source) => {
  const t = source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(source) : new THREE.Texture(source);
  t.needsUpdate = true;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
export const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return texture(c);
};
export const put = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
  const o = new THREE.Mesh(geometry, material);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
};
const asMaterial = (c) => (c.isMaterial ? c : mat(c));
export const box = (w, h, d, c, x, y, z, r = 0.04, parent = scene) =>
  put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), asMaterial(c), x, y, z, parent);
export const cylinder = (a, b, h, c, x, y, z, parent = scene) => put(new THREE.CylinderGeometry(a, b, h, 40), asMaterial(c), x, y, z, parent);
/** A surface that shines by itself, such as a screen. */
export const lit = (map, w, h, x, y, z, parent = scene) => {
  const o = put(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }), x, y, z, parent);
  o.userData.noShadow = true;
  return o;
};
const standing = [];
/** A cut-out picture that always faces the camera. */
export const cutout = (map, x, y, z, w, h = w) => {
  const o = put(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }), x, y + h / 2, z);
  standing.push(o);
  return o;
};

/** Smooth path through [t, [numbers]], with soft speed changes. */
export const path = (keys) => (t) => {
  let k = keys.findIndex(([at]) => at > t);
  if (k === 0) return keys[0][1];
  if (k < 0) return keys.at(-1)[1];
  const slope = (i, n) => {
    const a = keys[Math.max(0, i - 1)];
    const b = keys[Math.min(keys.length - 1, i + 1)];
    if (i === 0 || i === keys.length - 1 || keys[i][2] === 'stop') return 0;
    return (b[1][n] - a[1][n]) / (b[0] - a[0]);
  };
  const [t0, p0] = keys[k - 1];
  const [t1, p1] = keys[k];
  const d = t1 - t0;
  const s = (t - t0) / d;
  return p0.map((v, n) => {
    const [s2, s3] = [s * s, s * s * s];
    return (2 * s3 - 3 * s2 + 1) * v + (s3 - 2 * s2 + s) * d * slope(k - 1, n) + (3 * s2 - 2 * s3) * p1[n] + (s3 - s2) * d * slope(k, n);
  });
};

/* ---------- The film ---------- */
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const raw = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const print = new THREE.Scene();
print.add(
  new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { t: { value: raw.texture } },
      depthTest: false,
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D t;
        void main() {
          vec3 c = max(texture2D(t, v).rgb, 0.);
          c = min(c, .8) + .2 * (1. - exp(-max(c - .8, 0.) / .2));
          gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
        }`,
    })
  )
);
print.children[0].frustumCulled = false;

/**
 * `place(t)` sets up the moment t, `light(t)` bakes the light again if things have moved. `lead(t)` says where the robot is that shows the way:
 * [x, y, z, size, turn] in the world, or null. The player draws him, not the film.
 */
export function film({ place, lead, light: relight }) {
  const saved = document.createElement('canvas');
  [saved.width, saved.height] = SAVE;
  const pen = saved.getContext('2d', { alpha: false });
  pen.imageSmoothingQuality = 'high';
  const set = (t) => {
    place(t);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const o of standing) o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z) * (o.userData.follow ?? 0.8);
    scene.updateMatrixWorld();
  };
  window.robotAt = (t) => {
    const at = lead(t, set);
    if (!at) return null;
    const p = V(at[0], at[1], at[2]);
    const depth = -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
    if (depth < 0.1) return null;
    p.project(camera);
    const tall = (at[3] / (2 * depth * Math.tan((camera.fov * Math.PI) / 360))) * SAVE[1];
    return [(p.x * SAVE[0]) / 2, (-p.y * SAVE[1]) / 2, tall, at[4]].map((v) => +v.toFixed(3));
  };
  let guide;
  window.picture = async (t, withRobot = false) => {
    set(t);
    relight?.(t);
    gather();
    renderer.setRenderTarget(raw);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(print, flat);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(renderer.domElement, 0, 0, saved.width, saved.height);
    const at = withRobot && window.robotAt(t);
    if (at) {
      guide ??= await image('/robot.png');
      pen.setTransform(Math.cos(at[3]), Math.sin(at[3]), -Math.sin(at[3]), Math.cos(at[3]), saved.width / 2 + at[0], saved.height / 2 + at[1]);
      pen.drawImage(guide, -at[2] / 2, -at[2] / 2, at[2], at[2]);
    }
    return saved.toDataURL('image/png').split(',')[1];
  };
  /** Turn and zoom (as one complex number) and shift that carry the picture at t0 onto the one at t1. */
  const ray = new THREE.Raycaster();
  window.motion = (t0, t1) => {
    set(t0);
    const solid = [];
    scene.traverse((o) => o.isMesh && o.visible && solid.push(o));
    const pairs = [];
    const points = [];
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 5; j++) {
        const s = new THREE.Vector2((i + 0.5) / 3.5 - 1, (j + 0.5) / 2.5 - 1);
        ray.setFromCamera(s, camera);
        const hit = ray.intersectObjects(solid, false)[0];
        if (hit) points.push([s, hit.point]);
      }
    set(t1);
    for (const [s, p] of points) {
      p.project(camera);
      if (p.z < 1 && Math.abs(p.x) < 1.4 && Math.abs(p.y) < 1.4) pairs.push([[(s.x * SAVE[0]) / 2, (-s.y * SAVE[1]) / 2], [(p.x * SAVE[0]) / 2, (-p.y * SAVE[1]) / 2]]);
    }
    if (pairs.length < 4) return [1, 0, 0, 0];
    const mean = (k, axis) => pairs.reduce((total, pair) => total + pair[k][axis], 0) / pairs.length;
    const [ax, ay, bx, by] = [mean(0, 0), mean(0, 1), mean(1, 0), mean(1, 1)];
    let re = 0, im = 0, size = 0;
    for (const [[x, y], [u, v]] of pairs) {
      const [dx, dy, du, dv] = [x - ax, y - ay, u - bx, v - by];
      re += dx * du + dy * dv;
      im += dx * dv - dy * du;
      size += dx * dx + dy * dy;
    }
    re /= size;
    im /= size;
    return [re, im, bx - (re * ax - im * ay), by - (im * ax + re * ay)].map((v) => +v.toFixed(5));
  };
}

/**
 * Outline of what can be seen of everything that carries a `thing` name, at the moment t:
 * name -> closed loops [x, y, x, y, ...], measured from the middle of the picture.
 */
export const outlines = (t) => {
  window.robotAt(t);
  const [w, h] = SAVE;
  const target = new THREE.WebGLRenderTarget(w, h);
  const names = [];
  const worn = [];
  scene.traverseVisible((o) => {
    if (!o.isMesh) return;
    worn.push([o, o.material]);
    let owner = o;
    while (owner && !owner.userData.thing) owner = owner.parent;
    const name = owner?.userData.thing;
    if (name && !names.includes(name)) names.push(name);
    const cut = o.material.alphaTest > 0;
    if (o.material.transparent) o.visible = false;
    o.material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { id: { value: name ? (names.indexOf(name) + 1) / 255 : 0 }, map: { value: cut ? o.material.map : null }, cut: { value: cut ? 1 : 0 } },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 v; uniform float id; uniform float cut; uniform sampler2D map; void main() { if (cut > .5 && texture2D(map, v).a < .5) discard; gl_FragColor = vec4(id, 0., 0., 1.); }',
    });
  });
  const back = scene.background;
  scene.background = null;
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.render(scene, camera);
  const pixels = new Uint8Array(w * h * 4);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
  renderer.setRenderTarget(null);
  scene.background = back;
  for (const [o, m] of worn) (o.material.dispose(), (o.material = m), (o.visible = true));
  const thinned = (points, off) => {
    // Leaves out every point that is closer than `off` to the line between its neighbours
    const keep = new Set([0, points.length - 1]);
    const walk = (a, b) => {
      const [[ax, ay], [bx, by]] = [points[a], points[b]];
      const long = Math.hypot(bx - ax, by - ay) || 1;
      let [far, at] = [off, 0];
      for (let i = a + 1; i < b; i++) {
        const d = a === 0 && b === points.length - 1 ? Math.hypot(points[i][0] - ax, points[i][1] - ay) : Math.abs((bx - ax) * (ay - points[i][1]) - (ax - points[i][0]) * (by - ay)) / long;
        if (d > far) [far, at] = [d, i];
      }
      if (at) (keep.add(at), walk(a, at), walk(at, b));
    };
    walk(0, points.length - 1);
    return [...keep].sort((a, b) => a - b).map((i) => points[i]);
  };
  return Object.fromEntries(
    names.map((name, n) => {
      const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && pixels[(y * w + x) * 4] === n + 1;
      // The edges of all pixels at the border, each one from corner to corner with the thing on its left
      const edges = new Map();
      const add = (x, y, u, v) => edges.set(`${x} ${y}`, [...(edges.get(`${x} ${y}`) ?? []), [u, v]]);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!inside(x, y)) continue;
          if (!inside(x, y - 1)) add(x, y, x + 1, y);
          if (!inside(x + 1, y)) add(x + 1, y, x + 1, y + 1);
          if (!inside(x, y + 1)) add(x + 1, y + 1, x, y + 1);
          if (!inside(x - 1, y)) add(x, y + 1, x, y);
        }
      const loops = [];
      while (edges.size) {
        const [key] = edges.keys();
        const loop = [key.split(' ').map(Number)];
        for (;;) {
          const from = loop.at(-1).join(' ');
          const list = edges.get(from);
          if (!list) break;
          loop.push(list.pop());
          if (!list.length) edges.delete(from);
        }
        const area = loop.reduce((sum, [x, y], i) => sum + x * loop[(i + 1) % loop.length][1] - loop[(i + 1) % loop.length][0] * y, 0) / 2;
        // Holes run the other way round. They and the crumbs are left out
        if (area > (w * h) / 16000) loops.push([area, thinned(loop, 1.7).slice(0, -1).flatMap(([x, y]) => [Math.round(x - w / 2), Math.round(h / 2 - y)])]);
      }
      return [name, loops.sort((a, b) => b[0] - a[0]).map(([, points]) => points)];
    })
  );
};
