/**
 * One braided cable on a desk, drawn away from the page's own thread. It writes the name, and the scroll pulls it from
 * one drawing into the next: the old one is swallowed at its right end while the new one unfolds at the left. In the
 * end its plug finds the socket. Many computers draw this without a graphics card, so everything that stands still
 * (the desk) is left to the page, and only the band with the cable is drawn.
 */
import { chase, clamp, ease, lerp, seg } from '@/lib/motion/math';
import { DOT, Stroke, WINDOW, makeStrokes } from './cableShapes';

export type CableMessage =
  /** `tones`: the colour of the cable at every position, from 0 to 1. */
  | { canvas: OffscreenCanvas; calm: boolean; tones: number[][] }
  /** In pixels of the canvas. */
  | { width: number; height: number }
  /** 0 to 4 are the drawings, 5 is the straight cable, 6 the plug in the socket. */
  | { position: number }
  /** From -1 to 1, y upwards. */
  | { pointer: [number, number] | null }
  /** A click: a wave runs through the cable from here. */
  | { burst: [number, number] }
  | { visible: boolean };

const STRAIGHT = 5;
/** Seconds it takes to write the name. */
const WRITE = 3.4;
const VERTEX = 8;
const HEAD = '#version 300 es\nprecision highp float;\n';

const STRIP = `${HEAD}
layout(location = 0) in vec4 aPlace; // x, y, and the way across
layout(location = 1) in vec4 aMore;  // along, side, depth, room in the bend
uniform vec2 uView, uShift; uniform float uR, uSpread, uNear, uFree, uEdge;
out vec2 vAt; out vec2 vSide; out float vX;
void main() {
  float wide = min(uR * uSpread, max(uR, max(aMore.w * .85, uFree))) + uEdge;
  vec2 p = aPlace.xy + uShift + aPlace.zw * aMore.y * wide;
  vAt = vec2(aMore.x / uR, aMore.y * (uEdge > 0. ? wide / uR : 1.)); vSide = aPlace.zw; vX = p.x;
  gl_Position = vec4(p / uView, -aMore.z * .9 + uNear, 1.);
}`;

/** From a small picture of random dots: working it out for every pixel takes too long. */
const NOISE = `
uniform sampler2D uGrain;
float hash(vec2 p) { return texelFetch(uGrain, ivec2(floor(p)) & 255, 0).r; }
float noise(vec2 p) { return texture(uGrain, p / 256.).r; }`;

const CABLE = `${HEAD}
in vec2 vAt; in vec2 vSide; out vec4 colour; uniform float uTime, uPower, uR, uEdge; uniform vec2 uLight; uniform vec3 uTone;
${NOISE}
void main() {
  float v = clamp(vAt.y, -.999, .999), l = vAt.x, turn = asin(v) / 1.5708, px = fwidth(l), fine = smoothstep(.55, .16, px);
  // Two sets of strands that go over and under each other
  float a = l * .62 + turn * 1.5, b = l * .62 - turn * 1.5, top = mod(floor(a) + floor(b), 2.);
  float across = fract(top < .5 ? a : b), along = top < .5 ? b : a, id = floor(top < .5 ? a : b) + top * 17.;
  float q = across * 2. - 1., round = sqrt(max(0., 1. - q * q)), dip = smoothstep(0., .22, fract(along)) * smoothstep(1., .78, fract(along));
  float bump = mix(.8, .42 + .58 * round * (.55 + .45 * dip), fine);
  vec3 n = normalize(vec3(vSide * (v + q * .28 * fine * sqrt(1. - v * v)), sqrt(1. - v * v)));
  vec3 light = normalize(vec3(uLight, .95));
  float d = clamp(dot(n, light) * .72 + .3, 0., 1.);
  vec3 base = uTone * mix(vec3(.94), uTone * .55 + .1, .25 + .35 * hash(vec2(id, top)));
  // Every fifth strand is white
  float white = step(mod(id + top * 2., 5.), .5);
  base = mix(base, vec3(.93, .97, 1.), white * mix(.35, 1., fine));
  float fibre = noise(vec2(across * 9. + id * 3., along * 5.));
  base *= mix(1., .82 + .32 * fibre, fine);
  vec3 c = base * mix(.16, 1.12, d) * bump;
  c += vec3(.75, .9, 1.) * pow(clamp(dot(reflect(-light, n), vec3(0, 0, 1)), 0., 1.), 22.) * .34 * bump;
  // Light that travels inside
  float run = fract(l / 74. - uTime * .3), pulse = smoothstep(.0, .16, run) * smoothstep(.2, .16, run);
  c += (uTone * .9 + .22) * pulse * uPower * (.5 + (1. - round * fine));
  colour = vec4(c, clamp((1. - abs(vAt.y)) * uR / uEdge + .5, 0., 1.));
}`;

/** What lies around the cable: its shadow on the desk (0) and on itself (1), and its glow (2). */
const AROUND = `${HEAD}
in vec2 vAt; in float vX; out vec4 colour; uniform float uKind, uTime, uPower, uR; uniform vec2 uGap; uniform vec3 uTone;
void main() {
  // Fades out before a plug, so that the strip does not end in an edge
  float ends = uGap.y > uGap.x ? smoothstep(0., uR * 9., max(uGap.x - vX, vX - uGap.y)) : 1.;
  float far = max(0., 1. - vAt.y * vAt.y) * ends;
  if (uKind < 1.5) { colour = vec4(0., .015, .05, uKind < .5 ? .85 * far * far : .55 * pow(far, 1.4)); return; }
  float run = fract(vAt.x / 74. - uTime * .3), pulse = smoothstep(.0, .16, run) * smoothstep(.24, .16, run);
  colour = vec4(uTone * far * far * far * (.12 + .75 * pulse) * uPower, 0.);
}`;

const FULL = `${HEAD}layout(location = 0) in vec2 aAt; out vec2 vP; uniform vec2 uView; void main() { vP = aAt * uView; gl_Position = vec4(aAt, 0., 1.); }`;
/** Lays the small picture with the shadow and the glow on the page. */
const DESK = `${HEAD}
in vec2 vP; out vec4 colour; uniform vec2 uView; uniform sampler2D uSoft;
void main() { vec4 soft = texture(uSoft, vP / uView * .5 + .5); colour = vec4(vec3(0., .015, .05) * soft.a + soft.rgb, soft.a); }`;

const PART_VERTEX = `${HEAD}layout(location = 0) in vec2 aAt; uniform vec2 uView, uAt; uniform float uAngle, uR; out vec2 vP;
void main() { vP = aAt * vec2(11., 4.5); float c = cos(uAngle), s = sin(uAngle); vec2 p = vP * uR; gl_Position = vec4((uAt + vec2(p.x * c - p.y * s, p.x * s + p.y * c)) / uView, -.95, 1.); }`;
/** Lengths in radii of the cable. 0 is the plug, 1 the socket, 2 the dot of the i, a small triangle as in the logo. */
const PART = `${HEAD}
in vec2 vP; out vec4 colour; uniform float uKind, uAngle, uLit, uSize; uniform vec2 uLight;
float box(vec2 p, vec2 size, float r) { vec2 q = abs(p) - size + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float tri(vec2 p) { return max(abs(p.x) * .866 + p.y * .5, -p.y) - .5; }
vec4 over(vec4 a, vec4 b) { return vec4(mix(a.rgb, b.rgb, b.a), a.a + b.a * (1. - a.a)); }
vec3 tube(vec3 base, float y, float shine) {
  y = clamp(y, -.98, .98); float side = dot(vec2(-sin(uAngle), cos(uAngle)), uLight);
  vec3 n = vec3(0., y, sqrt(1. - y * y)), l = normalize(vec3(0., side, .95));
  float d = clamp(dot(n, l) * .75 + .28, 0., 1.);
  return base * mix(.2, 1.1, d) + shine * pow(clamp(dot(reflect(-l, n), vec3(0, 0, 1)), 0., 1.), 26.);
}
void main() {
  vec2 p = vP; float w = fwidth(p.x) + fwidth(p.y), k = 1. / w; vec4 c = vec4(0.);
  if (uKind > 1.5) {
    float d = tri(p / 2.3) * 2.3; vec2 s = p - vec2(.5, -.9);
    c = vec4(0., .015, .05, .5 * smoothstep(1.2, -.8, tri(s / 2.3) * 2.3));
    c = over(c, vec4(mix(vec3(.008, .545, .937), vec3(1.), smoothstep(-.9, 1.8, p.y) * .28), clamp(.5 - d * k, 0., 1.)));
    c.a *= uSize; colour = c; return;
  }
  bool plug = uKind < .5;
  vec2 drop = p - vec2(.7, -1.5);
  float shadow = min(box(drop - vec2(plug ? 2.6 : 3.4, 0.), vec2(plug ? 3. : 3.8, 2.), .8), plug ? box(drop - vec2(6.6, 0.), vec2(2., 1.2), .3) : 9.);
  c = vec4(0., .015, .05, .5 * smoothstep(1.5, -1.1, shadow));
  vec3 shell = vec3(.93, .96, 1.), metal = vec3(.62, .68, .76), blue = vec3(.008, .545, .937);
  if (plug) {
    float ridge = .72 + .28 * smoothstep(-.4, .5, sin(p.x * 6.3));
    c = over(c, vec4(tube(blue * .8 * ridge, p.y / 1.35, .25), clamp(.5 - box(p - vec2(-1.2, 0.), vec2(1.7, 1.35), .5) * k, 0., 1.)));
    float tip = box(p - vec2(7., 0.), vec2(1.9, 1.15), .28);
    vec3 steel = tube(metal, p.y / 1.15, .8) * (1. - .55 * smoothstep(.2, .1, abs(length(p - vec2(7.4, 0.)) - .34)));
    c = over(c, vec4(steel, clamp(.5 - tip * k, 0., 1.)));
    c = over(c, vec4(tube(shell, p.y / 2.05, .5), clamp(.5 - box(p - vec2(2.8, 0.), vec2(2.7, 2.05), .7) * k, 0., 1.)));
    vec2 logo = vec2(p.y, -(p.x - 2.7)) * vec2(1., 1.);
    c = over(c, vec4(blue, clamp(.5 - tri(vec2(logo.x, -logo.y) / 1.1) * 1.1 * k, 0., 1.)));
  } else {
    float ridge = .72 + .28 * smoothstep(-.4, .5, sin(p.x * 6.3));
    c = over(c, vec4(tube(blue * .8 * ridge, p.y / 1.35, .25), clamp(.5 - box(p - vec2(8., 0.), vec2(1.7, 1.35), .5) * k, 0., 1.)));
    c = over(c, vec4(tube(shell, p.y / 2.05, .5), clamp(.5 - box(p - vec2(3.4, 0.), vec2(3.4, 2.05), .7) * k, 0., 1.)));
    c = over(c, vec4(tube(vec3(.07, .1, .16), p.y / 2.05, .3), clamp(.5 - box(p - vec2(.55, 0.), vec2(.38, 2.05), .3) * k, 0., 1.)));
    float lamp = length(p - vec2(4.2, 0.)) - .42;
    c = over(c, vec4(mix(vec3(.35, .4, .48), vec3(.3, .85, 1.), uLit), clamp(.5 - lamp * k, 0., 1.)));
    c.rgb += vec3(.1, .5, .8) * uLit * exp(-max(lamp, 0.) * 2.2) * c.a;
  }
  colour = c;
}`;

let gl: WebGL2RenderingContext | null = null;
let calm = false;
let width = 0;
let height = 0;
/** Part of the sharpest picture. */
let sharp = 1;
/** No graphics card: the processor draws, and gets fewer pixels from the start. */
let slow = false;
const SLOW_PIXELS = 1.15e6;
let wanted = 0;
let position = 0;
let tones: number[][] = [];
/** Clicks: where, and when. */
let waves: { x: number; y: number; born: number }[] = [];
const WAVE = 1.5;
let visible = false;
let running = false;
let pointer: [number, number] | null = null;
let touch = 0;
const aim = [0, 0];
let written = 0;
let time = 0;
let last = 0;
let load = 16;
let counted = 0;

type Program = { use: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
let programs: Record<'desk' | 'around' | 'cable' | 'part', Program>;
let strokes: Stroke[] = [];
const MOST = 2300;
const points = new Float32Array(MOST * 2);
const strip = new Float32Array(MOST * 2 * VERTEX);
let vertices: WebGLBuffer | null = null;
let ribbon: WebGLVertexArrayObject | null = null;
let square: WebGLVertexArrayObject | null = null;
/** Shadow and glow are drawn this much smaller: they are soft anyway. */
const SOFT = 3;
let softly: WebGLFramebuffer | null = null;
/** How far the glow reaches, in radii of the cable. */
const GLOW = 8;
/** The part of the screen that the cable and its light can touch, column by column. The rest is not drawn. */
const COLUMNS = 40;
const lows = new Float32Array(COLUMNS + 2);
const highs = new Float32Array(COLUMNS + 2);
const hull = new Float32Array((COLUMNS + 1) * 4);
let edges: WebGLBuffer | null = null;
let outline: WebGLVertexArrayObject | null = null;

function program(vertex: string, fragment: string): Program {
  const g = gl!;
  const made = g.createProgram()!;
  for (const [kind, source] of [[g.VERTEX_SHADER, vertex], [g.FRAGMENT_SHADER, fragment]] as const) {
    const shader = g.createShader(kind)!;
    g.shaderSource(shader, source);
    g.compileShader(shader);
    if (!g.getShaderParameter(shader, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(shader) ?? 'shader');
    g.attachShader(made, shader);
  }
  g.linkProgram(made);
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    use: made,
    at: (name) => {
      if (!places.has(name)) places.set(name, g.getUniformLocation(made, name));
      return places.get(name)!;
    },
  };
}

function setUp(canvas: OffscreenCanvas) {
  gl = canvas.getContext('webgl2', { antialias: false, stencil: true, powerPreference: 'high-performance' });
  if (!gl) return;
  const about = gl.getExtension('WEBGL_debug_renderer_info');
  slow = !!about && /basic render|swiftshader|llvmpipe|software/i.test(String(gl.getParameter(about.UNMASKED_RENDERER_WEBGL)));
  programs = { desk: program(FULL, DESK), around: program(STRIP, AROUND), cable: program(STRIP, CABLE), part: program(PART_VERTEX, PART) };
  strokes = makeStrokes();
  const dots = Uint8Array.from({ length: 256 * 256 }, () => Math.random() * 256);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, dots);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  softly = gl.createFramebuffer();
  ribbon = gl.createVertexArray();
  gl.bindVertexArray(ribbon);
  vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, strip.byteLength, gl.DYNAMIC_DRAW);
  for (const k of [0, 1]) {
    gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(k, 4, gl.FLOAT, false, VERTEX * 4, k * 16);
  }
  outline = gl.createVertexArray();
  gl.bindVertexArray(outline);
  edges = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, edges);
  gl.bufferData(gl.ARRAY_BUFFER, hull.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  square = gl.createVertexArray();
  gl.bindVertexArray(square);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

/** Size of a drawing on this screen. */
const fit = (stroke: Stroke, wide: number) => {
  const name = stroke === strokes[0];
  // The small screen stands above the drawings on an upright display, and beside them on a wide one
  return Math.min((wide * (name || wide <= 1 ? 1.8 : 1.27)) / stroke.width, (wide <= 1 && !name ? 0.32 : 0.82) / stroke.height);
};

/** Lays the cable. Returns how many points it has, and what else stands on the desk. */
function lay(wide: number) {
  const p = clamp(position, 0, STRAIGHT);
  const k = Math.min(STRAIGHT - 1, Math.floor(p));
  const t = p - k;
  const [old, next] = [strokes[k], strokes[k + 1] as Stroke | undefined];
  const oldSize = fit(old, wide);
  const nextSize = next ? fit(next, wide) : oldSize;
  const e = ease.inOut(t);
  const radius = lerp(old.thick * oldSize, next ? next.thick * nextSize : Math.min(0.036, wide * 0.036), e);

  let n = 1;
  let x = 0;
  let y = 0;
  points[0] = -7;
  points[1] = 0;
  points[2] = 0;
  points[3] = 0;
  n = 2;
  const run = (stroke: Stroke, size: number, amount: (along: number) => number) => {
    const count = stroke.steps.length / 2;
    const from = [x, y];
    for (let i = 0; i < count; i++) {
      const s = size * amount(i / count);
      const [dx, dy] = [stroke.steps[i * 2] * s, stroke.steps[i * 2 + 1] * s];
      x += dx;
      y += dy;
      // Swallowed: no point of its own
      if (Math.abs(x - points[n * 2 - 2]) + Math.abs(y - points[n * 2 - 1]) < 0.0012) continue;
      points[n * 2] = x;
      points[n * 2 + 1] = y;
      n++;
    }
    return { from, to: [x, y] };
  };
  const newer = next && t > 0 ? run(next, nextSize, (u) => ease.inOut(clamp(t * 1.75 - 0.3 - (1 - u) * 0.45))) : { from: [0, 0], to: [0, 0] };
  const start = n;
  const older = run(old, oldSize, (u) => 1 - ease.inOut(clamp(t * 1.75 - (1 - u) * 0.45)));
  points[n * 2] = x + 7;
  points[n * 2 + 1] = y;
  n++;
  const base = -0.06;
  // On wide screens the drawings make room for the small screen on the right
  const aside = wide <= 1 ? 0 : -0.29 * wide * ease.soft(clamp(p)) * (1 - ease.soft(clamp(p - STRAIGHT + 1)));
  const shiftX = aside - lerp((older.from[0] + older.to[0]) / 2, (newer.from[0] + newer.to[0]) / 2, e);
  const shiftY = base - lerp(older.from[1], newer.from[1], e);
  for (let i = 0; i < n; i++) {
    points[i * 2] += shiftX;
    points[i * 2 + 1] += shiftY;
  }
  return { n, start, radius, base, size: oldSize, first: [older.from[0] + shiftX, older.from[1] + shiftY], second: [newer.from[0] + shiftX, newer.from[1] + shiftY], nextSize };
}

/** The pointer pushes the cable aside, and it breathes a little. */
function nudge(n: number, wide: number, size: number) {
  if (calm) return;
  const [mx, my] = [aim[0] * wide, aim[1]];
  for (let i = 0; i < n; i++) {
    const dx = points[i * 2] - mx;
    const dy = points[i * 2 + 1] - my;
    const d = dx * dx + dy * dy;
    const push = d < 0.3 ? (touch * 0.05 * Math.exp(-d * 22)) / Math.sqrt(d + 0.004) : 0;
    let [ox, oy] = [dx * push, dy * push + Math.sin(points[i * 2] * 2.1 + time * 0.9) * 0.006 * Math.min(1, size * 3)];
    for (const { x, y, born } of waves) {
      const [wx, wy] = [points[i * 2] - x * wide, points[i * 2 + 1] - y];
      const far = Math.hypot(wx, wy) + 0.02;
      const age = (time - born) / WAVE;
      const near = 1 - Math.abs(far - age * 2.6) / 0.34;
      if (near <= 0 || age > 1) continue;
      const force = (Math.sin(near * Math.PI * 0.5) ** 2 * (1 - age) * 0.085) / far;
      ox += wx * force;
      oy += wy * force;
    }
    points[i * 2] += ox;
    points[i * 2 + 1] += oy;
  }
}

/** Two vertices for every point: where, the way across, how far along, and how much room the bend leaves. */
function spin(n: number) {
  let along = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
    const [px, py, qx, qy] = [points[a * 2], points[a * 2 + 1], points[b * 2], points[b * 2 + 1]];
    const [x, y] = [points[i * 2], points[i * 2 + 1]];
    if (i) along += Math.hypot(x - points[i * 2 - 2], y - points[i * 2 - 1]);
    const long = Math.hypot(qx - px, qy - py) || 1;
    const [tx, ty] = [(qx - px) / long, (qy - py) / long];
    let room = 9;
    if (i && i < n - 1) {
      const cross = (x - px) * (qy - y) - (y - py) * (qx - x);
      const product = Math.hypot(x - px, y - py) * Math.hypot(qx - x, qy - y) * long;
      room = Math.min(9, product / Math.max(1e-7, Math.abs(cross) * 2));
    }
    for (const side of [-1, 1]) strip.set([x, y, -ty, tx, along, side, i / n, room], (i * 2 + (side > 0 ? 1 : 0)) * VERTEX);
  }
  // Towards and away from a tight bend the room changes little by little
  for (const way of [1, -1]) {
    let before = 9;
    for (let i = way > 0 ? 0 : n - 1; i >= 0 && i < n; i += way) {
      const o = i * 2 * VERTEX + 7;
      before = Math.min(strip[o], before + 0.006);
      strip[o] = strip[o + VERTEX] = before;
    }
  }
}

function around(n: number, wide: number, reach: number, flat: number | null) {
  lows.fill(flat === null ? 1 : flat - reach);
  highs.fill(flat === null ? -1 : flat + reach);
  const column = (x: number) => Math.floor(clamp((x / wide + 1) / 2, -0.02, 1.02) * COLUMNS) + 1;
  if (flat === null)
    for (let i = 1; i < n; i++) {
      const [x, y, X, Y] = [points[i * 2 - 2], points[i * 2 - 1], points[i * 2], points[i * 2 + 1]];
      const from = Math.max(0, column(Math.min(x, X) - reach));
      const to = Math.min(COLUMNS + 1, column(Math.max(x, X) + reach));
      for (let c = from; c <= to; c++) {
        lows[c] = Math.min(lows[c], y - reach, Y - reach);
        highs[c] = Math.max(highs[c], y + reach, Y + reach);
      }
    }
  for (let c = 0; c <= COLUMNS; c++) {
    const x = (c / COLUMNS) * 2 - 1;
    hull.set([x, Math.min(lows[c], lows[c + 1]), x, Math.max(highs[c], highs[c + 1])], c * 4);
  }
  return hull;
}

function draw() {
  if (!gl || !width) return;
  const wide = width / height;
  const { n, start, radius, base, size, first, second, nextSize } = lay(wide);
  nudge(n, wide, size);
  spin(n);

  // The plug: at the tip while it writes, and again when the cable comes to the socket
  let shown = n;
  let plug: { x: number; y: number; angle: number } | null = null;
  let socket = 9;
  let gap = [0, 0];
  const ending = clamp(position - STRAIGHT);
  if (written < 1) {
    const at = start + (n - 1 - start) * written;
    shown = Math.max(2, Math.floor(at));
    const i = Math.min(n - 2, shown);
    const j = Math.max(0, i - 3);
    plug = { x: points[i * 2 - 2], y: points[i * 2 - 1], angle: Math.atan2(points[i * 2 - 1] - points[j * 2 - 1], points[i * 2 - 2] - points[j * 2 - 2]) };
  }
  const arrive = seg(position, STRAIGHT - 0.12, STRAIGHT + 0.42, ease.out);
  const plugged = seg(position, STRAIGHT + 0.45, STRAIGHT + 0.62, ease.in);
  if (arrive > 0 && written >= 1) {
    const away = wide + 0.6;
    const x = lerp(away, -Math.min(0.42, wide * 0.3), arrive);
    const tip = lerp(x, -radius * 5.4, plugged);
    const y = base + (calm ? 0 : Math.sin(time * 0.9) * 0.004);
    plug = { x: tip, y, angle: 0 };
    socket = lerp(away, Math.min(0.34, wide * 0.26), arrive) * (1 - plugged);
    // One straight cable up to the plug, and one from the socket on
    const ends = [[-7, tip - radius * 1.6], [socket + radius * 8.4, socket + 9]];
    gap = [ends[0][1], ends[1][0]];
    let v = 0;
    for (const [from, to] of ends) for (const px of [from, to]) for (const side of [-1, 1]) strip.set([px, y, 0, 1, px + 7, side, v++ / 100, 9], (v - 1) * VERTEX);
  }
  const straight = arrive > 0 && written >= 1;
  const stop = clamp(Math.floor(position), 0, tones.length - 2);
  const tone = tones[stop].map((v, i) => lerp(v, tones[stop + 1][i], ease.soft(clamp(position - stop))));
  const g = gl;
  const light = [-0.45 + aim[0] * 0.35 * touch, 0.75 + aim[1] * 0.2 * touch];
  const drop = [-light[0] * radius * 1.5, -light[1] * radius * 1.7];
  const power = (0.6 + 0.4 * seg(ending, 0.6, 0.7)) * (1 - 0.75 * seg(ending, 0.7, 1));
  const start4 = (p: Program) => {
    g.useProgram(p.use);
    g.uniform2f(p.at('uView'), wide, 1);
    g.uniform2f(p.at('uLight'), light[0], light[1]);
    g.uniform3f(p.at('uTone'), tone[0], tone[1], tone[2]);
    g.uniform1f(p.at('uTime'), calm ? 0.4 : time);
    g.uniform1f(p.at('uPower'), power);
    g.uniform1f(p.at('uR'), radius);
  };
  g.bindVertexArray(ribbon);
  g.bindBuffer(g.ARRAY_BUFFER, vertices);
  g.bufferSubData(g.ARRAY_BUFFER, 0, strip, 0, (straight ? 8 : n * 2) * VERTEX);
  const lines = (p: Program, spread: number, shift: number[], near: number, free: number, edge: number) => {
    g.uniform1f(p.at('uSpread'), spread);
    g.uniform2f(p.at('uShift'), shift[0], shift[1]);
    g.uniform1f(p.at('uNear'), near);
    g.uniform1f(p.at('uFree'), free);
    g.uniform1f(p.at('uEdge'), edge);
    if (straight) {
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      g.drawArrays(g.TRIANGLE_STRIP, 4, 4);
    } else g.drawArrays(g.TRIANGLE_STRIP, 0, shown * 2);
  };

  // Shadow and glow first, small. The strongest wins, so that bends and crossings do not burn out
  g.bindFramebuffer(g.FRAMEBUFFER, softly);
  g.viewport(0, 0, Math.ceil(width / SOFT), Math.ceil(height / SOFT));
  g.disable(g.DEPTH_TEST);
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT);
  g.enable(g.BLEND);
  g.blendEquation(g.MAX);
  start4(programs.around);
  g.uniform2f(programs.around.at('uGap'), gap[0], gap[1]);
  g.uniform1f(programs.around.at('uKind'), 0);
  g.colorMask(false, false, false, true);
  lines(programs.around, 3.4, drop, 0, 0, 0);
  g.colorMask(true, true, true, false);
  g.uniform1f(programs.around.at('uKind'), 2);
  lines(programs.around, GLOW, [0, 0], 0, 9, 0);
  g.colorMask(true, true, true, true);
  g.blendEquation(g.FUNC_ADD);
  g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.disable(g.BLEND);

  g.bindFramebuffer(g.FRAMEBUFFER, null);
  g.viewport(0, 0, width, height);
  g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT);
  start4(programs.desk);
  g.uniform1i(programs.desk.at('uSoft'), 1);
  g.bindVertexArray(outline);
  g.bindBuffer(g.ARRAY_BUFFER, edges);
  g.bufferSubData(g.ARRAY_BUFFER, 0, around(n, wide, radius * (GLOW + 0.5), straight ? base : null));
  g.drawArrays(g.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);

  // The cable lies in the order in which it was drawn: every part on top of the ones before
  g.bindVertexArray(ribbon);
  g.enable(g.BLEND);
  g.enable(g.DEPTH_TEST);
  g.depthFunc(g.LEQUAL);
  // Marks where the cable is
  g.enable(g.STENCIL_TEST);
  g.stencilFunc(g.ALWAYS, 1, 1);
  g.stencilOp(g.KEEP, g.KEEP, g.REPLACE);
  start4(programs.cable);
  lines(programs.cable, 1, [0, 0], 0, 0, 2 / height);
  // Its shadow where it crosses itself, on the part below
  if (!straight) {
    g.depthMask(false);
    g.stencilFunc(g.EQUAL, 1, 1);
    start4(programs.around);
    g.uniform1f(programs.around.at('uKind'), 1);
    lines(programs.around, 2.3, [drop[0] * 0.25, drop[1] * 0.25], (0.9 * 14) / n, 0, 0);
    g.depthMask(true);
  }
  g.disable(g.STENCIL_TEST);
  g.disable(g.DEPTH_TEST);

  g.bindVertexArray(square);
  const part = (kind: number, x: number, y: number, angle: number, more = 1) => {
    start4(programs.part);
    g.uniform1f(programs.part.at('uKind'), kind);
    g.uniform2f(programs.part.at('uAt'), x, y);
    g.uniform1f(programs.part.at('uAngle'), angle);
    g.uniform1f(programs.part.at('uSize'), more);
    g.uniform1f(programs.part.at('uLit'), ending ? seg(position, STRAIGHT + 0.6, STRAIGHT + 0.66) : 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  };
  if (plug) part(0, plug.x, plug.y, plug.angle);
  if (straight) part(1, socket, plug!.y, 0);
  const dot = seg(written, 0.32, 0.4) * (1 - seg(position, 0.04, 0.3));
  if (dot > 0 && position < 1) part(2, first[0] + DOT[0] * size, first[1] + DOT[1] * size + (1 - dot) * 0.12, 0, dot);
  const pane = seg(position, 2.88, 2.98) * (1 - seg(position, 3.02, 3.14));
  const [at, large] = position < 3 ? [second, nextSize] : [first, size];
  if (pane > 0) part(2, at[0] + WINDOW[0] * large, at[1] + WINDOW[1] * large, 0, pane);
}

const nextFrame = (f: (now: number) => void) => (self.requestAnimationFrame ? self.requestAnimationFrame(f) : setTimeout(() => f(performance.now()), 16));

function size() {
  if (!gl || !width) return;
  gl.canvas.width = width;
  gl.canvas.height = height;
  // Texture 1 stays bound to its place
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Math.ceil(width / SOFT), Math.ceil(height / SOFT), 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, softly);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

/** Fewer pixels before fewer frames. */
let full = [0, 0];
function tune(ms: number) {
  // One long wait is not a slow computer
  load += (Math.min(ms, 50) - load) * 0.03;
  if (++counted < 90 || load < 27 || sharp <= 0.7) return;
  sharp = Math.max(0.7, sharp * 0.88);
  counted = 0;
  load = 17;
  [width, height] = full.map((v) => Math.round(v * sharp));
  size();
}

function tick(now: number) {
  if (!visible || calm) {
    running = false;
    return;
  }
  const ms = now - last;
  const step = Math.min(0.05, ms / 1000);
  last = now;
  time += step;
  tune(ms);
  waves = waves.filter(({ born }) => time - born < WAVE);
  position = chase(position, wanted, 9, step);
  if (Math.abs(wanted - position) < 0.0004) position = wanted;
  // Whoever scrolls on does not wait for the last letter
  written = Math.min(1, written + step / WRITE + (position > 0.02 ? step * 2.5 : 0));
  touch = chase(touch, pointer ? 1 : 0, 5, step);
  if (pointer) for (const k of [0, 1]) aim[k] = chase(aim[k], pointer[k], 8, step);
  draw();
  nextFrame(tick);
}

function wake() {
  if (!gl) return;
  if (calm) {
    position = wanted;
    written = 1;
    draw();
  } else if (visible && !running) {
    running = true;
    last = performance.now();
    nextFrame(tick);
  }
}

addEventListener('message', ({ data }: MessageEvent<CableMessage>) => {
  if ('canvas' in data) {
    ({ calm, tones } = data);
    setUp(data.canvas);
  } else if ('width' in data) {
    full = [data.width, data.height];
    if (slow) sharp = Math.min(sharp, Math.max(0.7, Math.sqrt(SLOW_PIXELS / (data.width * data.height))));
    [width, height] = full.map((v) => Math.round(v * sharp));
    size();
    if (gl) {
      draw();
      postMessage('ready');
    }
  } else if ('position' in data) wanted = data.position;
  else if ('pointer' in data) ({ pointer } = data);
  else if ('burst' in data) waves.push({ x: data.burst[0], y: data.burst[1], born: time });
  else ({ visible } = data);
  wake();
});
