// A bright photo studio for the scroll films: soft daylight, contact shadows and glossy surfaces.
// The things in a scene stand still, so what every lamp can see is worked out once (`bake`) and
// each frame only looks it up. A scene calls `film` with functions of the moment t (0 to 1).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { surface } from '/surfaces.js';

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
  middle: { value: V(0, 0, 0) },
  span: { value: 10 },
};
const cubeOf = () => {
  const t = new THREE.WebGLCubeRenderTarget(512, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  return t;
};
const cubes = [cubeOf(), cubeOf()];
/** Colours of the sun and the sky, two bulbs with real shadows, and the glow of the screens. */
export const glow = {
  sunTo: { value: V(0, 1, 0) },
  sunShine: { value: V(1, 1, 1) },
  skyShine: { value: V(1, 1, 1) },
  bulbAt: { value: [V(0, 0, 0), V(0, 0, 0)] },
  bulbShine: { value: [V(0, 0, 0), V(0, 0, 0)] },
  /** Share of a bulb's light that passes through its shade. */
  bulbThrough: { value: [0, 0] },
  farA: { value: cubes[0].texture },
  farB: { value: cubes[1].texture },
  hazeAt: { value: V(0, 0, 0) },
  hazeShine: { value: V(0, 0, 0) },
  exposure: { value: 1 },
};
/** Light that comes back from walls, floor and things: kept in a grid of points, as four numbers for every colour. */
const GRID = [9, 6, 8];
const LOW = V(-4.25, 0.16, -3.72);
const HIGH = V(4.4, 5.6, 3.9);
const volume = () => {
  const t = new THREE.Data3DTexture(new Float32Array(GRID[0] * GRID[1] * GRID[2] * 4), ...GRID);
  t.type = THREE.FloatType;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
const bounce = { backR: { value: volume() }, backG: { value: volume() }, backB: { value: volume() } };
const GATHER = `
uniform vec3 sunTo; uniform vec3 sunShine; uniform vec3 skyShine; uniform vec3 bulbAt[2]; uniform vec3 bulbShine[2]; uniform float bulbThrough[2];
uniform highp samplerCube farA; uniform highp samplerCube farB; uniform vec3 hazeAt; uniform vec3 hazeShine;
uniform highp sampler3D backR; uniform highp sampler3D backG; uniform highp sampler3D backB;
vec3 bounced(vec3 p, vec3 n) {
  vec3 size = vec3(${GRID.map((v) => `${v}.`).join(', ')});
  vec3 k = clamp((p + n * .3 - vec3(${LOW.toArray().join(', ')})) / vec3(${HIGH.clone().sub(LOW).toArray().join(', ')}), 0., 1.);
  k = (k * (size - 1.) + .5) / size;
  vec4 way = vec4(1., n);
  return max(vec3(dot(texture(backR, k), way), dot(texture(backG, k), way), dot(texture(backB, k), way)), 0.);
}
float bulbSeen(int i, vec3 from, vec3 n) {
  vec3 d = from + n * .02 - bulbAt[i];
  float away = length(d); d /= away;
  vec3 a = normalize(abs(d.y) < .9 ? cross(d, vec3(0., 1., 0.)) : cross(d, vec3(1., 0., 0.))); vec3 b = cross(d, a);
  float seen = 0.;
  for (int k = 0; k < 20; k++) {
    float r = sqrt((float(k) + .5) / 20.) * .034; float t = float(k) * 2.39996;
    vec3 w = d + (a * cos(t) + b * sin(t)) * r;
    float far = i == 0 ? textureLod(farA, w, 0.).r : textureLod(farB, w, 0.).r;
    seen += step(away - .025 - away * .012, far);
  }
  return seen / 20.;
}
// Everything but the sun and the sky
vec3 otherLight(vec3 p, vec3 plain, vec3 n, float open) {
  vec3 sum = bounced(p, n) * (.25 + .75 * open);
  for (int i = 0; i < 2; i++) {
    if (bulbShine[i].x <= 0.) continue;
    vec3 d = bulbAt[i] - p; float far = dot(d, d); d /= sqrt(far);
    float through = bulbThrough[i];
    sum += bulbShine[i] * max(dot(n, d), 0.) * mix(bulbSeen(i, p, plain), 1., through) / (.06 + far);
  }
  vec3 h = hazeAt - p; float hazeFar = dot(h, h); h /= sqrt(hazeFar);
  sum += hazeShine * (max(dot(n, h), 0.) * .85 + .15) / (1. + hazeFar) * (.3 + .7 * open);
  return sum;
}`;
const LAMPLIGHT = `
uniform highp sampler2DArray seen; uniform vec3 toLamp[${LAMPS}]; uniform vec3 across[${LAMPS}]; uniform vec3 upward[${LAMPS}];
uniform vec3 middle; uniform float span;
float reach(vec3 p, int i) {
  vec2 uv = vec2(dot(p, across[i]), dot(p, upward[i])) / (2. * span) + .5;
  // Every lamp of the sun looks a little to the side: together they make a smooth edge instead of steps
  if (i < ${KEYS}) { float r = sqrt((float(i) + .5) / ${KEYS}.) * 2.2; float w = float(i) * 2.39996; uv += vec2(cos(w), sin(w)) * r / ${MAP}.; }
  if (min(uv.x, uv.y) < 0. || max(uv.x, uv.y) > 1.) return 1.;
  float z = dot(p, toLamp[i]);
  vec2 s = uv * ${MAP}. - .5; ivec2 c = ivec2(floor(s)); vec2 f = fract(s);
  vec4 d = vec4(texelFetch(seen, ivec3(clamp(c, 0, ${MAP - 1}), i), 0).r, texelFetch(seen, ivec3(clamp(c + ivec2(1, 0), 0, ${MAP - 1}), i), 0).r,
    texelFetch(seen, ivec3(clamp(c + ivec2(0, 1), 0, ${MAP - 1}), i), 0).r, texelFetch(seen, ivec3(clamp(c + 1, 0, ${MAP - 1}), i), 0).r);
  vec4 v = step(d, vec4(z + span * (i < ${KEYS} ? .0042 : .0028)));
  return mix(mix(v.x, v.y, f.x), mix(v.z, v.w, f.x), f.y);
}
// The sun comes in through a tall window of a wall that is not in the picture
float panes(vec3 p, vec3 d) {
  if (d.x < .05) return 0.;
  vec3 q = p + d * ((7.4 - p.x) / d.x);
  vec2 k = vec2(q.z - 4.1, q.y - 6.1);
  vec2 half2 = vec2(4.2, 4.35);
  if (abs(k.x) > half2.x || abs(k.y) > half2.y) return 0.;
  vec2 bar = abs(fract(k / vec2(2.8, 2.9) + .5) - .5);
  bar = (.5 - bar) * vec2(2.8, 2.9);
  vec2 border = smoothstep(vec2(0.), vec2(.35), half2 - abs(k));
  return smoothstep(.02, .42, bar.x) * smoothstep(.02, .36, bar.y) * border.x * border.y;
}
// How much of the sun and of the sky arrives at a point, and how open the sky is there
vec4 lamplight(vec3 at, vec3 n) {
  vec3 from = at - middle + n * span * .0026;
  float sunny = 0., bright = 0., open = 0., most = 0.;
  for (int i = 0; i < ${LAMPS}; i++) {
    float facing = dot(n, toLamp[i]);
    if (facing <= 0.) continue;
    float free = reach(from, i);
    if (i < ${KEYS}) sunny += facing * free * mix(.04, 1., panes(at, toLamp[i])); else { bright += facing * free; open += facing * free; most += facing; }
  }
  return vec4(sunny / ${KEYS}., bright / ${LAMPS - KEYS}. * 1.8, 0., most > 0. ? open / most : .4);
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
  found = all > 0. ? sum / all : vec4(.2, .3, 0., .5);
  return all > .15 && c.x >= -1 && c.y >= -1 && c.x <= most.x && c.y <= most.y;
}`;
const LOOKUP = `${FIND}
${GATHER}
varying vec3 inWorld; varying vec3 inThing; varying vec3 thingNormal; uniform mat3 normalMatrix; uniform float exposure;
uniform highp sampler2D halfLight; uniform highp sampler2D halfPlace;
uniform sampler2D detail; uniform vec3 detailLook; uniform int grain; uniform float fuzz;
uniform sampler2D mirrored; uniform mat4 mirrorView; uniform float polish;
vec3 faceUp; float madeLight = 1.; float madeRough = 1.;
vec3 along(vec3 v) { return grain == 1 ? v.yxz : grain == 2 ? v.zyx : v; }
// Lays the surface on from three sides and returns the normal, bent by it
vec3 madeOf() {
  vec3 n = along(normalize(thingNormal + 1e-5)); vec3 p = along(inThing) * detailLook.x;
  vec3 w = pow(abs(n), vec3(6.)); w /= w.x + w.y + w.z;
  vec4 a = texture2D(detail, p.zy), b = texture2D(detail, p.xz), c = texture2D(detail, p.xy);
  vec4 all = a * w.x + b * w.y + c * w.z;
  madeLight = all.b; madeRough = all.a;
  vec3 bend = vec3(0., a.g - .5, a.r - .5) * w.x + vec3(b.r - .5, 0., b.g - .5) * w.y + vec3(c.r - .5, c.g - .5, 0.) * w.z;
  return normalize(normalMatrix * along(normalize(n - bend * detailLook.y)));
}
vec4 quickLight(vec3 n) {
  vec4 found;
  find(halfLight, halfPlace, gl_FragCoord.xy * .5 - .5, inWorld, n, distance(inWorld, cameraPosition), true, found);
  return found;
}
// The curve of a film: soft shoulders, deep but open shadows
vec3 develop(vec3 c) {
  // Pixels at an edge can look past the surface they belong to
  if (any(isnan(c)) || any(isinf(c))) c = vec3(.05);
  c = min(c, vec3(12.)) * exposure;
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, .8);
  return clamp(c, 0., 1.);
}`;
const LIT = `
vec3 worldNormal = inverseTransformDirection(normal, viewMatrix);
vec3 flatNormal = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
vec4 lamps = quickLight(flatNormal);
// The half picture knows the flat surface: grain and weave are lit here
float faces = max(dot(worldNormal, sunTo), 0.) / max(dot(flatNormal, sunTo), .12);
float sunny = lamps.x * min(faces, 2.);
vec3 other = otherLight(inWorld, flatNormal, worldNormal, lamps.a);
vec3 arrives = sunShine * sunny + skyShine * lamps.y + other;
float edge = pow(1. - saturate(dot(normal, geometryViewDir)), 3.);
reflectedLight.directDiffuse += diffuseColor.rgb * arrives * (1. + fuzz * edge * 2.4);
reflectedLight.indirectDiffuse *= 0.;
vec3 sunView = normalize((viewMatrix * vec4(sunTo, 0.)).xyz);
reflectedLight.directSpecular += min(sunShine * lamps.x / max(dot(flatNormal, sunTo), .12) * max(dot(worldNormal, sunTo), 0.) * PI * BRDF_GGX(sunView, geometryViewDir, normal, material), vec3(3.)) * (1. - fuzz * .8);
for (int i = 0; i < 2; i++) {
  if (bulbShine[i].x <= 0.) continue;
  vec3 d = bulbAt[i] - inWorld; float far = dot(d, d); d /= sqrt(far);
  reflectedLight.directSpecular += min(bulbShine[i] * max(dot(worldNormal, d), 0.) / (.06 + far) * bulbSeen(i, inWorld, flatNormal) * PI * BRDF_GGX(normalize((viewMatrix * vec4(d, 0.)).xyz), geometryViewDir, normal, material), vec3(3.)) * (1. - fuzz * .8);
}
float mirror = (.25 + .75 * lamps.a) * (1. - fuzz * .7);
reflectedLight.indirectSpecular *= mirror;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= mirror;
#endif
if (polish > 0. && flatNormal.y > .9) {
  vec4 m = mirrorView * vec4(inWorld, 1.);
  vec2 uv = m.xy / m.w * .5 + .5 + (worldNormal.xz - flatNormal.xz) * .05;
  vec3 back = textureLod(mirrored, clamp(uv, 0., 1.), 1.2).rgb * .5 + textureLod(mirrored, uv, 2.6).rgb * .5;
  float f = .05 + .95 * pow(1. - saturate(dot(normal, geometryViewDir)), 5.);
  reflectedLight.indirectSpecular = back * f * polish * (1.3 - madeRough * .6);
}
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
const mirrorPicture = new THREE.WebGLRenderTarget(Math.ceil(W / 4), Math.ceil(H / 4), { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
const mirrorView = { value: new THREE.Matrix4() };
/**
 * `kind`: what it is made of (surfaces.js). `fine`: how often that repeats in one unit, `bumpy`: how deep it is,
 * `grain`: the way it runs (x, y or z), `fuzz`: how much light its fibres catch at the edges, `polish`: mirrors the room (floor only).
 */
export const mat = (color, { kind = 'smooth', fine = 0.5, bumpy = 1, grain = 'x', fuzz = 0, polish = 0, contrast = 1, ...more } = {}) => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...more });
  const own = {
    detail: { value: surface(kind) },
    detailLook: { value: V(fine, bumpy, contrast) },
    grain: { value: 'xyz'.indexOf(grain) },
    fuzz: { value: fuzz },
    polish: { value: polish },
    mirrored: { value: mirrorPicture.texture },
    mirrorView,
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light, glow, bounce, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 shift; varying vec3 inWorld; varying vec3 inThing; varying vec3 thingNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        inThing = position + shift; thingNormal = normal;
        inWorld = (modelMatrix * vec4(transformed, 1.)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LOOKUP}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = madeOf() * faceDirection; diffuseColor.rgb *= pow(diffuseColor.rgb + .001, vec3(max(0., .72 - madeLight) * detailLook.z)) * (1. + (madeLight - .72) * detailLook.z);')
      .replace('#include <lights_physical_fragment>', 'roughnessFactor = clamp(roughnessFactor * (.45 + .7 * madeRough), .04, 1.);\n#include <lights_physical_fragment>')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIT}`)
      .replace('#include <opaque_fragment>', 'outgoingLight = develop(outgoingLight);\n#include <opaque_fragment>');
  };
  return m;
};

/* The same things in a simple coat that works from any side: for the light that comes back, the reflections and the floor */
const coat = { mirroring: { value: 0 } };
const coats = new Map();
const coatOf = (m) => {
  if (!coats.has(m))
    coats.set(
      m,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        side: THREE.DoubleSide,
        uniforms: { ...(({ halfLight, halfPlace, ...lamps }) => lamps)(light), ...glow, ...bounce, ...coat, paint: { value: m.color }, own: { value: m.emissive }, map: { value: m.map }, mapped: { value: m.map ? 1 : 0 } },
        vertexShader: 'out vec3 at; out vec3 n; out vec2 v; void main() { v = uv; vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; n = (vec4(normalMatrix * normal, 0.) * viewMatrix).xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `precision highp float; precision highp int; in vec3 at; in vec3 n; in vec2 v; out vec4 c; uniform vec3 paint; uniform vec3 own; uniform sampler2D map; uniform float mapped; uniform float mirroring;
          ${LAMPLIGHT} ${GATHER}
          void main() {
            if (mirroring > .5 && at.y < .05) discard;
            vec3 m = normalize(gl_FrontFacing ? n : -n);
            vec4 lit = lamplight(at, m);
            vec3 p = paint * (mapped > .5 ? texture(map, v).rgb : vec3(1.));
            c = vec4(p * .8 * (sunShine * lit.x + skyShine * lit.y + otherLight(at, m, m, lit.a)) + own * 3.5, gl_FrontFacing ? 1. : 0.);
          }`,
      })
    );
  return coats.get(m);
};
/** The coat of everything that is made into one piece: its colours are in the points. */
const joinedCoat = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  side: THREE.DoubleSide,
  uniforms: { ...(({ halfLight, halfPlace, ...lamps }) => lamps)(light), ...glow, ...bounce },
  vertexShader: 'in vec3 tint; in vec3 own; out vec3 at; out vec3 n; out vec3 paint; out vec3 shine; void main() { at = position; n = normal; paint = tint; shine = own; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: `precision highp float; precision highp int; in vec3 at; in vec3 n; in vec3 paint; in vec3 shine; out vec4 c;
    ${LAMPLIGHT} ${GATHER}
    void main() {
      vec3 m = normalize(gl_FrontFacing ? n : -n);
      vec4 lit = lamplight(at, m);
      c = vec4(paint * .8 * (sunShine * lit.x + skyShine * lit.y + otherLight(at, m, m, lit.a)) + shine * 3.5, gl_FrontFacing ? 1. : 0.);
    }`,
});
/** One geometry of many things, where they stand now. `more` gives every thing extra numbers for its points. */
const joined = (list, shapeOf, more = {}) => {
  const shapes = list.map(shapeOf);
  const count = shapes.reduce((sum, g) => sum + g.attributes.position.count, 0);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const extra = Object.fromEntries(Object.keys(more).map((name) => [name, new Float32Array(count * 3)]));
  const index = [];
  let from = 0;
  const turned = new THREE.Matrix3();
  shapes.forEach((g, k) => {
    const o = list[k];
    const [p, n] = [g.attributes.position, g.attributes.normal];
    const e = o.matrixWorld.elements;
    if (e.some(Number.isNaN) || p.array.some(Number.isNaN)) console.error('NAN', g.type, JSON.stringify(g.parameters ?? {}).slice(0, 150), o.position.toArray().join(' '), o.parent.position.toArray().join(' '));
    const r = turned.getNormalMatrix(o.matrixWorld).elements;
    for (let i = 0; i < p.count; i++) {
      const at = (from + i) * 3;
      const [x, y, z, a, b, c] = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)];
      for (let u = 0; u < 3; u++) {
        position[at + u] = e[u] * x + e[u + 4] * y + e[u + 8] * z + e[u + 12];
        normal[at + u] = r[u] * a + r[u + 3] * b + r[u + 6] * c;
      }
    }
    for (const name in more) {
      const v = more[name](o);
      for (let i = from; i < from + p.count; i++) extra[name].set(v, i * 3);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(from + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) index.push(from + i);
    from += p.count;
  });
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.BufferAttribute(position, 3));
  made.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  for (const name in extra) made.setAttribute(name, new THREE.BufferAttribute(extra[name], 3));
  made.setIndex(new THREE.BufferAttribute(Uint32Array.from(index), 1));
  return made;
};
/** Runs `work` while everything wears its coat. */
const inCoats = (work, hidden = () => false) => {
  const things = [];
  scene.traverseVisible((o) => o.isMesh && things.push([o, o.material]));
  for (const [o, m] of things) {
    if (hidden(o)) o.visible = false;
    else if (m.isMeshPhysicalMaterial) o.material = coatOf(m);
  }
  work();
  for (const [o, material] of things) Object.assign(o, { material, visible: true });
};
const reflectFloor = () => {
  const eye = new THREE.PerspectiveCamera();
  const level = 0.045;
  const flip = (p) => p.setY(2 * level - p.y);
  const at = camera.getWorldPosition(V(0, 0, 0));
  const to = camera.getWorldDirection(V(0, 0, 0)).add(at);
  eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  eye.up.y *= -1;
  eye.position.copy(flip(at));
  eye.lookAt(flip(to));
  eye.updateMatrixWorld();
  eye.projectionMatrix.copy(camera.projectionMatrix);
  eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  mirrorView.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
  coat.mirroring.value = 1;
  inCoats(() => {
    renderer.setRenderTarget(mirrorPicture);
    renderer.render(scene, eye);
  }, (o) => o.userData.floor);
  coat.mirroring.value = 0;
};
const distanceCoat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { bulb: { value: V(0, 0, 0) } },
  vertexShader: 'varying vec3 p; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'varying vec3 p; uniform vec3 bulb; void main() { gl_FragColor = vec4(distance(p, bulb)); }',
});
const lookFromBulbs = () => {
  const hidden = [];
  scene.traverseVisible((o) => o.isMesh && (o.userData.noShadow || o.material.transparent || o.material.alphaTest > 0) && hidden.push(o));
  for (const o of hidden) o.visible = false;
  const back = scene.background;
  scene.background = null;
  renderer.setClearColor(new THREE.Color(1e4, 1e4, 1e4), 1);
  scene.overrideMaterial = distanceCoat;
  cubes.forEach((target, i) => {
    if (glow.bulbShine.value[i].x <= 0) return;
    distanceCoat.uniforms.bulb.value.copy(glow.bulbAt.value[i]);
    const eye = new THREE.CubeCamera(0.02, 60, target);
    eye.position.copy(glow.bulbAt.value[i]);
    eye.update(renderer, scene);
  });
  scene.overrideMaterial = null;
  scene.background = back;
  renderer.setClearColor(0, 1);
  for (const o of hidden) o.visible = true;
};
/** Light that comes back: every point of the grid looks around in six directions, twice, so that light goes on to the next wall. */
const TILE = 10;
const spread = (rounds) => {
  const [nx, ny, nz] = GRID;
  const count = nx * ny * nz;
  const across = 60;
  const down = Math.ceil((count * 6) / across);
  const sheet = new THREE.WebGLRenderTarget(across * TILE, down * TILE, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const eye = new THREE.PerspectiveCamera(90, 1, 0.03, 60);
  const ways = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((w) => V(...w));
  const back = scene.background;
  scene.background = null;
  const places = Array.from({ length: count }, (_, i) => V(lerp(LOW.x, HIGH.x, (i % nx) / (nx - 1)), lerp(LOW.y, HIGH.y, (Math.floor(i / nx) % ny) / (ny - 1)), lerp(LOW.z, HIGH.z, Math.floor(i / nx / ny) / (nz - 1))));
  const views = ways.map((w) => {
    eye.up.set(0, Math.abs(w.y) > 0.5 ? 0 : 1, Math.abs(w.y) > 0.5 ? 1 : 0);
    eye.position.set(0, 0, 0);
    eye.lookAt(w);
    eye.updateMatrixWorld();
    const [x, y, z] = [0, 1, 2].map((k) => V(0, 0, 0).setFromMatrixColumn(eye.matrixWorld, k));
    const rays = [];
    for (let j = 0; j < TILE; j++)
      for (let i = 0; i < TILE; i++) {
        const [a, b] = [((i + 0.5) / TILE) * 2 - 1, ((j + 0.5) / TILE) * 2 - 1];
        const d = 1 + a * a + b * b;
        rays.push([V(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, -1).normalize(), 4 / (TILE * TILE * d * Math.sqrt(d))]);
      }
    return [eye.quaternion.clone(), rays];
  });
  // Everything that wears the same coat in one piece: this looks at the room thousands of times
  const whole = new THREE.Scene();
  scene.updateMatrixWorld();
  const [solid, other] = [[], []];
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.material.transparent || o.material.alphaTest > 0 || o.userData.simple === false) return;
    (o.material.isMeshPhysicalMaterial ? solid : other).push(o);
  });
  const tint = ({ material: { color, map } }) => color.toArray().map((v) => (map ? v * 0.55 : v));
  whole.add(new THREE.Mesh(joined(solid, (o) => o.userData.simple ?? o.geometry, { tint, own: (o) => o.material.emissive.toArray() }), joinedCoat));
  for (const o of other) {
    const one = new THREE.Mesh(o.geometry.clone(), o.material);
    one.matrixAutoUpdate = false;
    one.matrix.copy(o.matrixWorld);
    whole.add(one);
  }
  window.corners = [whole.children[0].geometry.attributes.position.count, whole.children.length];
  for (const o of whole.children) o.frustumCulled = false;
  for (let round = 0; round < rounds; round++) {
    renderer.setRenderTarget(sheet);
    // No light comes from outside: the sky is counted already
    renderer.setClearColor(0, 1);
    renderer.clear();
    sheet.scissorTest = true;
    {
      renderer.autoClear = false;
      for (let i = 0; i < count; i++)
        for (let k = 0; k < 6; k++) {
          const n = i * 6 + k;
          sheet.viewport.set((n % across) * TILE, Math.floor(n / across) * TILE, TILE, TILE);
          sheet.scissor.copy(sheet.viewport);
          renderer.setRenderTarget(sheet);
          eye.position.copy(places[i]);
          eye.quaternion.copy(views[k][0]);
          eye.updateMatrixWorld();
          renderer.render(whole, eye);
        }
      renderer.autoClear = true;
    }
    const pixels = new Float32Array(sheet.width * sheet.height * 4);
    renderer.readRenderTargetPixels(sheet, 0, 0, sheet.width, sheet.height, pixels);
    const found = Array.from({ length: count }, (_, i) => {
      const sum = new Float32Array(12);
      let inside = 0;
      for (let k = 0; k < 6; k++) {
        const n = i * 6 + k;
        const [left, low] = [(n % across) * TILE, Math.floor(n / across) * TILE];
        views[k][1].forEach(([d, weight], r) => {
          const at = ((low + Math.floor(r / TILE)) * sheet.width + left + (r % TILE)) * 4;
          if (pixels[at + 3] < 0.5) inside += weight;
          for (let c = 0; c < 3; c++) {
            const v = (Math.min(pixels[at + c], 6) * weight) / (4 * Math.PI);
            sum[c * 4] += v;
            sum[c * 4 + 1] += v * d.x * 2;
            sum[c * 4 + 2] += v * d.y * 2;
            sum[c * 4 + 3] += v * d.z * 2;
          }
        });
      }
      return inside > 1.5 ? null : sum;
    });
    // Points inside a thing take over what is around them
    for (let pass = 0; pass < 4; pass++)
      found.slice().forEach((v, i, old) => {
        if (v) return;
        const near = [1, -1, nx, -nx, nx * ny, -nx * ny].map((s) => old[i + s]).filter(Boolean);
        if (near.length) found[i] = near[0].map((_, k) => near.reduce((sum, one) => sum + one[k], 0) / near.length);
      });
    [bounce.backR, bounce.backG, bounce.backB].forEach(({ value }, c) => {
      found.forEach((v, i) => v && value.image.data.set(v.subarray(c * 4, c * 4 + 4), i * 4));
      value.needsUpdate = true;
    });
  }
  sheet.dispose();
  for (const o of whole.children) o.geometry.dispose();
  renderer.setRenderTarget(null);
  scene.background = back;
};
/** What shiny things reflect: the room itself, with a bright studio outside it. */
let ownWorld;
const reflectRoom = () => {
  const maker = new THREE.PMREMGenerator(renderer);
  inCoats(() => {
    const made = maker.fromScene(scene, 0.015, 0.1, 100, { size: 256, position: V(0.9, 2.3, 0.6) });
    ownWorld?.dispose();
    ownWorld = made;
  }, (o) => o.material.transparent);
  scene.environment = ownWorld.texture;
  maker.dispose();
};

/** How near to the lamp things are. The nearest one stays, so it does not matter what is drawn first. */
const farness = (map) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    uniforms: { toLamp: { value: V(0, 1, 0) }, middle: light.middle, map: { value: map } },
    vertexShader: 'varying vec3 p; varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; at = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 p; varying vec2 at; uniform vec3 toLamp; uniform vec3 middle; uniform sampler2D map; void main() { ${map ? 'if (texture2D(map, at).a < .5) discard;' : ''} gl_FragColor = vec4(dot(p - middle, toLamp)); }`,
  });

let baked;
const cuts = new Map();
const plainFar = farness(null);
/** Looks at the scene from every lamp. `span` is half the size of the lit area around `middle`. */
/** What has not moved since the light was worked out as a whole, in one piece. */
let standingStill = null;
const stillMaps = () => new THREE.WebGLArrayRenderTarget(MAP, MAP, LAMPS, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
let keptMaps;
const copyLayer = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  depthTest: false,
  depthWrite: false,
  uniforms: { from: { value: null }, layer: { value: 0 } },
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: 'precision highp float; precision highp sampler2DArray; uniform sampler2DArray from; uniform int layer; out vec4 c; void main() { c = vec4(texelFetch(from, ivec3(ivec2(gl_FragCoord.xy), layer), 0).r); }',
});
const copying = new THREE.Scene();
copying.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyLayer));
copying.children[0].frustumCulled = false;
const joinStill = (visible, anew) => {
  const fits = (o) => !o.userData.noShadow && !(o.material.alphaTest > 0) && !o.material.transparent;
  if (anew || !standingStill) standingStill = { moved: new Set(), at: new Map(), mesh: null };
  const { moved, at } = standingStill;
  let changed = !standingStill.mesh;
  for (const [o, matrix] of at) if (!visible.has(o) || !matrix.equals(o.matrixWorld)) (moved.add(o), at.delete(o), (changed = true));
  if (!changed) return standingStill;
  standingStill.mesh?.geometry.dispose();
  const list = [...visible].filter((o) => fits(o) && !moved.has(o) && (at.size === 0 || at.has(o)));
  for (const o of list) at.has(o) || at.set(o, o.matrixWorld.clone());
  standingStill.mesh = new THREE.Mesh(joined(list, (o) => o.geometry), plainFar);
  standingStill.fresh = true;
  standingStill.mesh.frustumCulled = false;
  return standingStill;
};
const keptBounce = [];
/** Mixes the light that comes back by day (0) and at night (1), once `bake` has kept both. */
export const keepBounce = (k) =>
  Object.values(bounce).forEach(({ value }, c) => {
    const [day, dark] = [keptBounce[0][c], keptBounce[1][c]];
    value.image.data.forEach((_, i, all) => (all[i] = lerp(day[i], dark[i], k)));
    value.needsUpdate = true;
  });
/** `anew`: everything may stand elsewhere now. `keep`: 0 or 1 remembers the light that comes back for keepBounce, and leaves the reflections as they are. */
export function bake({ sun, middle, span, whole = true, keep, anew = whole }) {
  light.middle.value.copy(middle);
  light.span.value = span;
  baked ??= stillMaps();
  const target = baked;
  light.seen.value = target.texture;
  age = 0;
  const eye = new THREE.OrthographicCamera(-span, span, span, -span, 0.1, span * 8);
  const kept = [];
  scene.updateMatrixWorld();
  const visible = new Set();
  scene.traverseVisible((o) => o.isMesh && visible.add(o));
  const still = joinStill(visible, anew);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    kept.push([o, o.material, o.visible]);
    let cut = plainFar;
    if (o.material.alphaTest > 0) {
      cut = cuts.get(o.material.map) ?? farness(o.material.map);
      cuts.set(o.material.map, cut);
    }
    o.visible = o.visible && !o.userData.noShadow && !still.at.has(o) && (!o.material.transparent || o.material.alphaTest > 0);
    o.material = cut;
  });
  keptMaps ??= stillMaps();
  copyLayer.uniforms.from.value = keptMaps.texture;
  const alone = new THREE.Scene();
  alone.add(still.mesh);
  renderer.getContext().getExtension('EXT_float_blend');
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
    if (key) d.copy(s).addScaledVector(right, Math.cos(a) * r * 0.032).addScaledVector(V(0, 1, 0), Math.sin(a) * r * 0.032).normalize();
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
    for (const [o] of kept) o.material.uniforms.toLamp.value.copy(d);
    if (still.fresh) {
      renderer.setRenderTarget(keptMaps, i);
      renderer.clear();
      renderer.render(alone, eye);
    }
    copyLayer.uniforms.layer.value = i;
    renderer.setRenderTarget(target, i);
    renderer.autoClear = false;
    renderer.render(copying, eye);
    renderer.render(scene, eye);
    renderer.autoClear = true;
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(old, 1);
  scene.background = back;
  scene.fog = fog;
  still.fresh = false;
  for (const [o, material, visible] of kept) Object.assign(o, { material, visible });
  glow.sunTo.value.copy(s);
  lookFromBulbs();
  if (whole) {
    const [a, b] = [performance.now(), spread(2)];
    renderer.getContext().finish();
    if (keep === undefined) reflectRoom();
    else keptBounce[keep] = Object.values(bounce).map(({ value }) => value.image.data.slice());
    window.spent = [Math.round(performance.now() - a), b];
  }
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
let seed2 = 5;
const rnd2 = () => (seed2 = (seed2 * 16807) % 2147483647) / 2147483647;
export const put = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
  // Every thing is cut from another part of the wood or cloth
  const { count } = geometry.attributes.position;
  const [a, b, c] = [rnd2() * 7, rnd2() * 7, rnd2() * 7];
  geometry.setAttribute('shift', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => [a, b, c][i % 3]), 3));
  const o = new THREE.Mesh(geometry, material);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
};
const asMaterial = (c) => (c.isMaterial ? c : mat(c));
/** `simple` in userData is a plain stand-in for the light that comes back. */
export const box = (w, h, d, c, x, y, z, r = 0.04, parent = scene) => {
  const o = put(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 0.7 ? 5 : 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), asMaterial(c), x, y, z, parent);
  o.userData.simple = new THREE.BoxGeometry(w, h, d);
  return o;
};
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
const soft = [4, 16].map((n) => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.ceil(W / n), Math.ceil(H / n), { type: THREE.HalfFloatType })));
const blur = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, way: { value: new THREE.Vector2() }, first: { value: 0 } },
  depthTest: false,
  vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 way; uniform float first;
    void main() {
      vec3 sum = vec3(0.); float all = 0.;
      for (int i = -8; i <= 8; i++) {
        float w = exp(-float(i * i) / 22.); vec3 c = texture2D(t, v + way * float(i)).rgb;
        sum += (first > .5 ? min(max(c - 1.02, 0.), 3.) : c) * w; all += w;
      }
      gl_FragColor = vec4(sum / all, 1.);
    }`,
});
const blurring = new THREE.Scene();
blurring.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur));
blurring.children[0].frustumCulled = false;
/** The light around everything that is brighter than white. */
const halo = () => {
  let from = raw;
  for (const pair of soft)
    pair.forEach((to, k) => {
      blur.uniforms.t.value = from.texture;
      blur.uniforms.first.value = from === raw ? 1 : 0;
      blur.uniforms.way.value.set(k ? 0 : 1 / to.width, k ? 1 / to.height : 0);
      renderer.setRenderTarget(to);
      renderer.render(blurring, flat);
      from = to;
    });
};
const print = new THREE.Scene();
print.add(
  new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { t: { value: raw.texture }, near: { value: soft[0][1].texture }, far: { value: soft[1][1].texture } },
      depthTest: false,
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D t; uniform sampler2D near; uniform sampler2D far;
        void main() {
          vec3 c = max(texture2D(t, v).rgb, 0.) + texture2D(near, v).rgb * .35 + texture2D(far, v).rgb * .5;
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
    reflectFloor();
    renderer.setRenderTarget(raw);
    renderer.render(scene, camera);
    halo();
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
