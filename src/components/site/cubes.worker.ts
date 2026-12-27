/**
 * The hero's portrait, made of thousands of cubes that fly apart and come together as the other portrait, every time
 * in another way.
 * A first pass works out where every cube is, a second one only draws the three faces of it that can be seen. Many
 * computers do both without a graphics card, so nothing is worked out per corner.
 */
import { chase } from '@/lib/motion/math';
import { FACE, FACES, SIZE, makeFace, stretch } from './cubeFace';

export type CubesMessage =
  | { canvas: OffscreenCanvas; faces: ImageBitmap[] }
  /** In pixels of the canvas: its size, the middle of the portrait, and the length that is 1 in it. */
  | { width: number; height: number; x: number; y: number; unit: number }
  /** Takes the portrait apart in the way with this number, and builds the one of `face`. */
  | { move: number; face: number }
  /** Where the mouse is, in lengths of the portrait from its middle. */
  | { pointer: [number, number] | null }
  /** From 0 to 1: the scroll throws the cubes at the reader. */
  | { burst: number }
  | { visible: boolean };
/** The portrait is complete and still, or nothing can be drawn here. */
export type CubesEvent = 'whole' | 'failed';

/** Seconds it takes to fall apart and be built again. */
const MOVE = 5.8;
/** Seconds in which the finished cubes turn into the clear picture, from below. */
const CLEAR = 2.4;
/** Until the photograph certainly covers the cubes again. */
const COVER = 0.4;
const EYE = 4.8;
/** Cubes across the portrait, with a graphics card and without. */
const ACROSS = [104, 68];

const PLACE = `#version 300 es
precision highp float;
// The portrait that falls apart, and the one that is built
layout(location = 0) in vec4 aPlace0; layout(location = 1) in vec4 aPaint0;
layout(location = 2) in vec4 aPlace1; layout(location = 3) in vec4 aPaint1;
uniform vec3 uMouse; uniform vec2 uFaces; uniform float uT, uMove, uBurst, uTime, uHide, uLean, uCount, uTall, uCell, uClear;
// The middle and half the width, the three sides that are seen, their colours, and the piece of the photograph that
// the front carries. In the spare bytes of the colours: how clear the picture is, how high in the air, how much light
out vec4 oPlace; out vec3 oSide0, oSide1, oSide2; flat out uvec3 oPaint; out vec4 oPiece;

mat3 turnY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
mat3 turn(vec3 n, float a) {
  float c = cos(a), s = sin(a), k = 1. - c;
  return mat3(k*n.x*n.x + c, k*n.x*n.y + s*n.z, k*n.x*n.z - s*n.y, k*n.x*n.y - s*n.z, k*n.y*n.y + c, k*n.y*n.z + s*n.x, k*n.x*n.z + s*n.y, k*n.y*n.z - s*n.x, k*n.z*n.z + c);
}
float soft(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0., 1.); return t * t * t * (t * (t * 6. - 15.) + 10.); }
float bright(vec3 side) { return sqrt(.42 + .58 * smoothstep(-.3, .95, side.z) + .4 * max(0., side.y)); }
uint pack(vec3 c, float more) {
  uvec4 q = uvec4(clamp(vec4(c, more), 0., 1.) * 255. + .5);
  return q.r | q.g << 8 | q.b << 16 | q.a << 24;
}

void main() {
  float id = float(gl_VertexID), order = id / uCount;
  vec4 rnd = fract(sin(id * vec4(12.9898, 78.233, 37.719, 4.581) + 1.) * vec4(43758.5453, 24634.6345, 56445.2345, 18753.1234));
  // First every cube leaves, the upper ones ahead. Only when all are away do they change over to the other portrait,
  // and then they build it, from below. Sand runs down from below first
  float sand = step(2.5, uMove);
  float late = mix(order, 1. - order, sand) * .8 + rnd.x * .2;
  float gone = clamp((uT - late * .19) / .22, 0., 1.);
  float back = soft(0., 1., (uT - .55 - ((1. - order) * .8 + rnd.y * .2) * .17) / .23);
  float swap = soft(.42, .55, uT);
  vec4 place = mix(aPlace0, aPlace1, swap), own = mix(aPaint0, aPaint1, swap);
  float loose = own.w, half_ = place.w, spin = 0., away = soft(0., 1., gone) * (1. - back), yaw = uLean;
  vec3 home = place.xyz, p = home;

  if (uMove < .5) {
    // A screw: row after row turns, and opens into a spinning column
    float a = away * (rnd.y - .5) * 6.28318 + 6.28318 * (soft(0., 1., (uT - order * .19) / .8));
    float wide = .3 + .75 * sqrt(rnd.z);
    p = vec3(mix(home.x, wide, away), home.y * (1. + .12 * away) + away * (rnd.w - .5) * .3, home.z * (1. - away));
    p = turnY(a) * p;
    spin = away * (rnd.w - .5) * 5.;
  } else if (uMove < 1.5) {
    // A whirlwind, narrow at its foot
    float a = rnd.y * 6.28318 + uT * 17. * (.75 + .5 * rnd.z), high = 1. - order;
    float wide = (.16 + .95 * high * high) * (.75 + .4 * rnd.w);
    p = mix(home, vec3(cos(a) * wide, mix(-1.05, 1.02, high) + .1 * sin(a), sin(a) * wide), away);
    spin = away * (4. * rnd.z + uT * 9. * (rnd.w - .3));
  } else if (uMove < 2.5) {
    // Bursts, hangs in the air, and is pulled together again
    float far = length(home.xy - vec2(0., .1));
    away = (1. - pow(1. - clamp((uT - far * .07 - rnd.x * .03) / .2, 0., 1.), 3.)) * (1. - back);
    vec3 way = normalize(vec3(cos(rnd.y * 6.28318), sin(rnd.y * 6.28318), .35) + vec3(home.xy, 0.) * .8);
    p = mix(home, way * (.35 + 1.35 * sqrt(rnd.w)) * (1. + .12 * uT) + vec3(0., 0., rnd.z * .8), away);
    spin = away * (5. * (rnd.z - .3) + uT * 3. * (rnd.x - .5));
  } else {
    // Runs down like sand, and rises again
    away = gone * gone * (1. - back);
    float a = rnd.y * 6.28318, wide = sqrt(rnd.z) * 1.25, rise = sin(3.14159 * back);
    vec3 heap = vec3(cos(a) * wide, -.98 + .34 * exp(-wide * wide * 3.) * rnd.w, sin(a) * wide * .6);
    p = mix(home, heap, vec3(away * away, away, away * away));
    p.x += sin(home.y * 9. + uT * 12.) * .12 * rise;
    spin = away * 6. * (rnd.w - .4) + rise * 3. * rnd.x;
  }
  // The new portrait is a mosaic at first. A soft wave from below makes it clear, and lifts the cubes as it passes
  float clear = swap < .5 ? 1. : smoothstep(0., 1., (uClear * 1.4 - (home.y / uTall + .5)) / .4);
  float wave = clear * (1. - clear) * 4.;
  p.z += wave * .07;
  p = turnY(yaw) * p;
  // Built, it lies exactly on the photograph: what is nearer must not look bigger
  float level = mix((${EYE} - p.z) / ${EYE}, 1., clamp(away + uBurst * 8., 0., 1.));
  p.xy *= level;
  half_ *= level * (1.02 - .2 * away);
  p += loose * .022 * sin(uTime * (.6 + rnd.xyz) + rnd.yzw * 6.3);
  spin += loose * uTime * (rnd.y - .5) * .9;

  // Under the mouse the cubes come up out of the photograph, close enough together to stay a face
  vec2 off = p.xy - uMouse.xy;
  float push = uMouse.z * exp(-dot(off, off) / .05);
  p.xy += off * push * .35;
  p.z += push * (.12 + rnd.y * .3);
  spin += push * push * (rnd.z - .5) * 1.1;
  half_ *= 1. + push * .3;
  half_ *= max(max(1. - uHide, smoothstep(.1, .3, push)), loose);

  p.xy *= 1. + uBurst * (.9 + 2.6 * rnd.z);
  p.z += uBurst * (1.2 + 5. * rnd.x);
  spin += uBurst * 5. * (rnd.y + .2);
  half_ *= (1. - smoothstep(.75, 1., uBurst)) * step(p.z, ${EYE - 0.9});

  mat3 R = turnY(yaw);
  if (spin != 0.) R = R * turn(normalize(rnd.yzw - .5 + 1e-3), spin);
  vec3 eye = normalize(vec3(0., 0., ${EYE}) - p);
  oPlace = vec4(p, half_);
  vec3 seen = vec3(dot(R[0], eye) < 0. ? -1. : 1., dot(R[1], eye) < 0. ? -1. : 1., dot(R[2], eye) < 0. ? -1. : 1.);
  oSide0 = R[0] * seen.x;
  oSide1 = R[1] * seen.y;
  oSide2 = R[2] * seen.z;
  // In the air the dark ones catch some of the page's blue, or black hair could not be seen on black
  float air = clamp(max(away, max(uBurst * 2., max(push, loose * .06))), 0., 1.);
  vec3 paint = mix(own.rgb, own.rgb * 1.15 + vec3(.05, .13, .24) * (.4 + rnd.w), air);
  paint *= 1. + .22 * wave;
  float front = bright(oSide2);
  oPaint = uvec3(pack(paint * bright(oSide0), clear), pack(paint * bright(oSide1), air), pack(paint * front, front * .8));
  // Both photographs lie side by side. Far to the left: the back is seen, which carries none
  vec2 middle = vec2(home.x / ${FACE.toFixed(1)} + .5, .5 - home.y / uTall);
  oPiece = vec4(seen.z < 0. ? -9. : (middle.x + (swap < .5 ? uFaces.x : uFaces.y)) / ${FACES.length}., middle.y, seen.xy * uCell * .5 * vec2(1. / ${FACES.length}., -1.));
}`;
const EMPTY = `#version 300 es
precision mediump float;
void main() {}`;

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aCorner; // along the three sides, and the face whose colour it brings
layout(location = 1) in vec4 aPlace;
layout(location = 2) in vec3 aSide0; layout(location = 3) in vec3 aSide1; layout(location = 4) in vec3 aSide2;
layout(location = 5) in vec4 aPaint0; layout(location = 6) in vec4 aPaint1; layout(location = 7) in vec4 aPaint2;
layout(location = 8) in vec4 aPiece;
uniform vec2 uUnit, uMiddle; uniform float uPixels;
flat out vec3 vColour; flat out vec4 vLight; out vec2 vEdge; out vec2 vPiece;
void main() {
  vec3 at = (aSide0 * aCorner.x + aSide1 * aCorner.y + aSide2 * aCorner.z) * aPlace.w + aPlace.xyz;
  vColour = (aCorner.w < .5 ? aPaint0 : aCorner.w < 1.5 ? aPaint1 : aPaint2).rgb;
  float w = ${EYE} - at.z;
  // The outline is only drawn on cubes that are big enough to have one
  vLight = vec4(aPaint2.w * 1.25, aPaint1.w, aPaint0.w, aCorner.w > 1.5 && aPiece.x > -1. ? 1. : 0.);
  vPiece = aPiece.xy + aPiece.zw * aCorner.xy;
  vEdge = vec2(aCorner.x + aCorner.y + aCorner.z > 2. ? 0. : 1., smoothstep(2.2, 7., aPlace.w * uPixels * ${EYE} / w) * max(aPaint1.w, .8 - .8 * aPaint0.w));
  gl_Position = vec4(at.xy * uUnit * ${EYE} + uMiddle * w, ((w - .3) / 11.7 * 2. - 1.) * w, w);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
flat in vec3 vColour; flat in vec4 vLight; in vec2 vEdge; in vec2 vPiece; out vec4 colour;
uniform sampler2D uPhotos;
void main() {
  vec3 c = vColour;
  // Landed and clear, the cubes are one flat picture, cut to its outline
  if (vLight.w < .5) {
    if (vLight.y < .02 && vLight.z > .9) discard;
  } else {
    vec4 photo = texture(uPhotos, vPiece);
    if (photo.a < .45 * vLight.z * (1. - vLight.y * 4.)) discard;
    c = mix(c, (photo.rgb * (1. + .15 * vLight.y) + vec3(.045, .12, .22) * vLight.y) * vLight.x, smoothstep(.5, 1., photo.a) * vLight.z);
  }
  colour = vec4(c * (1. + vEdge.y * (.14 * smoothstep(.76, .88, vEdge.x) - .4 * smoothstep(.9, 1., vEdge.x))), 1.);
}`;

/** The corner nearest to the reader, and the six around it. The last corner of a triangle gives it its colour. */
const CORNERS = [[1, 1, 1, 0], [1, -1, -1, 0], [1, -1, 1, 0], [-1, -1, 1, 2], [-1, 1, 1, 2], [-1, 1, -1, 1], [1, 1, -1, 1]].flat();

const NAMES = ['uUnit', 'uMiddle', 'uMouse', 'uT', 'uMove', 'uBurst', 'uTime', 'uHide', 'uLean', 'uCount', 'uFaces', 'uTall', 'uCell', 'uClear', 'uPixels'] as const;
type Pass = { program: WebGLProgram; at: Record<(typeof NAMES)[number], WebGLUniformLocation | null>; vao: WebGLVertexArrayObject };
const post = (event: CubesEvent) => postMessage(event);

let canvas: OffscreenCanvas | null = null;
let gl: WebGL2RenderingContext | null = null;
let placing: Pass;
let drawing: Pass;
/** Where the first pass leaves the cubes. */
let cubes: WebGLBuffer;
let count = 0;
/** The cubes of every portrait, and which one is there. */
let stock: WebGLBuffer[] = [];
let shown = 0;
let former = 0;
let cell = 0;
let tall = 1;
const view = { width: 0, height: 0, x: 0, y: 0, unit: 1 };
let move = 0;
let t = 1;
let clear = 1;
/** Seconds since the portrait was complete. */
let still = 9;
const mouse = { x: 0, y: 0, on: 0, goal: null as [number, number] | null };
let burst = 0;
/** From 0 to 1: the photograph covers the cubes, so they need not be drawn. */
let hide = 0;
let visible = true;
let time = 0;
let last = 0;
let frame = 0;

/** Whether the processor has to do the work of a graphics card. */
function isSlow() {
  const g = new OffscreenCanvas(1, 1).getContext('webgl2');
  if (!g) return true;
  const info = g.getExtension('WEBGL_debug_renderer_info');
  const name = String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER));
  g.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|basic render/i.test(name);
}

/** Puts the portraits `from` and `to` where the first pass reads them. */
function attach(from: number, to: number) {
  const g = gl!;
  g.bindVertexArray(placing.vao);
  [from, to].forEach((face, side) => {
    g.bindBuffer(g.ARRAY_BUFFER, stock[face]);
    for (let i = 0; i < 2; i++) g.vertexAttribPointer(side * 2 + i, 4, g.FLOAT, false, SIZE * 4, i * 16);
  });
}

function start(faces: ImageBitmap[]) {
  const slow = isSlow();
  const g = canvas!.getContext('webgl2', { antialias: !slow, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!g) return false;
  const make = (vertex: string, fragment: string, keep: string[] = []): Pass | null => {
    const program = g.createProgram();
    for (const [type, source] of [[g.VERTEX_SHADER, vertex], [g.FRAGMENT_SHADER, fragment]] as const) {
      const shader = g.createShader(type)!;
      g.shaderSource(shader, source);
      g.compileShader(shader);
      g.attachShader(program, shader);
    }
    if (keep.length) g.transformFeedbackVaryings(program, keep, g.INTERLEAVED_ATTRIBS);
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) {
      console.error('Cubes:', g.getProgramInfoLog(program), ...g.getAttachedShaders(program)!.map((s) => g.getShaderInfoLog(s)));
      return null;
    }
    return { program, at: Object.fromEntries(NAMES.map((name) => [name, g.getUniformLocation(program, name)])) as Pass['at'], vao: g.createVertexArray()! };
  };
  const first = make(PLACE, EMPTY, ['oPlace', 'oSide0', 'oSide1', 'oSide2', 'oPaint', 'oPiece']);
  const second = make(VERTEX, FRAGMENT);
  if (!first || !second) return false;
  placing = first;
  drawing = second;
  g.enable(g.DEPTH_TEST);

  const w = ACROSS[slow ? 1 : 0];
  const { width, height } = faces[0];
  const sheet = new OffscreenCanvas(width * faces.length, height).getContext('2d')!;
  faces.forEach((face, i) => sheet.drawImage(face, i * width, 0, width, height));
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, sheet.canvas);
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, slow ? g.LINEAR_MIPMAP_NEAREST : g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  cell = 1 / w;
  tall = (FACE * Math.round((w * height) / width)) / w;
  const lists = faces.map((face) => {
    const h = Math.round((w * face.height) / face.width);
    const small = new OffscreenCanvas(w, h).getContext('2d')!;
    small.imageSmoothingQuality = 'high';
    small.drawImage(face, 0, 0, w, h);
    face.close();
    return makeFace(small.getImageData(0, 0, w, h).data, w, h);
  });
  count = Math.max(...lists.map((list) => list.length)) / SIZE;
  stock = lists.map((list) => {
    const buffer = g.createBuffer()!;
    g.bindBuffer(g.ARRAY_BUFFER, buffer);
    g.bufferData(g.ARRAY_BUFFER, stretch(list, count), g.STATIC_DRAW);
    return buffer;
  });
  g.bindVertexArray(placing.vao);
  for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i);

  g.bindVertexArray(drawing.vao);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(CORNERS), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint8Array([0, 6, 1, 0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6]), g.STATIC_DRAW);
  cubes = g.createBuffer()!;
  g.bindBuffer(g.ARRAY_BUFFER, cubes);
  g.bufferData(g.ARRAY_BUFFER, count * 80, g.DYNAMIC_COPY);
  for (let i = 1; i < 9; i++) {
    g.enableVertexAttribArray(i);
    g.vertexAttribDivisor(i, 1);
    if (i === 1) g.vertexAttribPointer(i, 4, g.FLOAT, false, 80, 0);
    else if (i < 5) g.vertexAttribPointer(i, 3, g.FLOAT, false, 80, 16 + (i - 2) * 12);
    else if (i < 8) g.vertexAttribPointer(i, 4, g.UNSIGNED_BYTE, true, 80, 52 + (i - 5) * 4);
    else g.vertexAttribPointer(i, 4, g.FLOAT, false, 80, 64);
  }
  gl = g;
  attach(0, 0);
  return true;
}

function draw(now: number) {
  frame = 0;
  if (!gl || !visible || !view.width) return;
  const g = gl;
  // Only the loose cubes drift now, and slowly: half the pictures will do
  if (hide === 1 && !mouse.goal && now - last < 30) {
    frame = requestAnimationFrame(draw);
    return;
  }
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
  last = now;
  time += dt;
  if (t < 1) {
    t = Math.min(1, t + dt / MOVE);
    still = 0;
  } else still += dt;
  if (clear < 1 && t > 0.96) {
    clear = Math.min(1, clear + dt / CLEAR);
    still = 0;
    if (clear === 1) post('whole');
  }
  hide = burst > 0.002 ? 0 : Math.min(1, Math.max(0, still - COVER) * 5);
  mouse.on = chase(mouse.on, mouse.goal && clear === 1 ? 1 : 0, 7, dt);
  if (mouse.goal) {
    const quick = mouse.on < 0.05 ? 1000 : 14;
    mouse.x = chase(mouse.x, mouse.goal[0], quick, dt);
    mouse.y = chase(mouse.y, mouse.goal[1], quick, dt);
  }
  if (canvas!.width !== view.width || canvas!.height !== view.height) {
    canvas!.width = view.width;
    canvas!.height = view.height;
    g.viewport(0, 0, view.width, view.height);
  }

  const { at } = placing;
  g.useProgram(placing.program);
  g.bindVertexArray(placing.vao);
  g.uniform3f(at.uMouse, mouse.x, mouse.y, mouse.on);
  g.uniform1f(at.uT, t);
  g.uniform1f(at.uMove, move);
  g.uniform1f(at.uBurst, burst);
  g.uniform1f(at.uTime, time);
  g.uniform1f(at.uHide, hide);
  // Seen a little from the side while it moves, and straight on when the photograph comes
  g.uniform1f(at.uLean, Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 2 * (move % 2 ? 0.45 : -0.45));
  g.uniform1f(at.uCount, count);
  g.uniform2f(at.uFaces, former, shown);
  g.uniform1f(at.uTall, tall);
  g.uniform1f(at.uClear, clear);
  g.uniform1f(at.uCell, cell);
  g.bindBuffer(g.ARRAY_BUFFER, null);
  g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, cubes);
  g.enable(g.RASTERIZER_DISCARD);
  g.beginTransformFeedback(g.POINTS);
  g.drawArrays(g.POINTS, 0, count);
  g.endTransformFeedback();
  g.disable(g.RASTERIZER_DISCARD);
  g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, null);

  g.useProgram(drawing.program);
  g.bindVertexArray(drawing.vao);
  g.uniform2f(drawing.at.uUnit, (view.unit * 2) / view.width, (view.unit * 2) / view.height);
  g.uniform2f(drawing.at.uMiddle, (view.x / view.width) * 2 - 1, 1 - (view.y / view.height) * 2);
  g.uniform1f(drawing.at.uPixels, view.unit);
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
  g.drawElementsInstanced(g.TRIANGLES, 18, g.UNSIGNED_BYTE, 0, count);
  frame = requestAnimationFrame(draw);
}

addEventListener('message', ({ data }: MessageEvent<CubesMessage>) => {
  if ('canvas' in data) {
    canvas = data.canvas;
    post(start(data.faces) ? 'whole' : 'failed');
  } else if ('unit' in data) Object.assign(view, data);
  else if ('move' in data) {
    if (clear < 1) return;
    move = data.move;
    attach(shown, data.face);
    former = shown;
    shown = data.face;
    t = 0;
    clear = 0;
  } else if ('pointer' in data) mouse.goal = data.pointer;
  else if ('burst' in data) burst = data.burst;
  else visible = data.visible;
  if (!frame) {
    last = 0;
    frame = requestAnimationFrame(draw);
  }
});
