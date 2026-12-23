/**
 * Plays the scroll film away from the page's own thread, so scrolling never waits for a picture.
 * The film is a file of WebP frames made by tools/film. Between two frames it shows a mix of both,
 * each moved along with the camera, so the film follows every pixel of scroll. The robot is not
 * part of the frames: he is drawn on top, so that he stays sharp while he flies.
 */
export type FilmMessage = { canvas: OffscreenCanvas; url: string; robot: string } | { moment: number };

type Four = [number, number, number, number];
/** The start of a film file, written by tools/film/render.mjs. */
type Head = {
  width: number;
  height: number;
  /** The moment (0 to 1) of every frame. */
  times: number[];
  /** Turn and zoom as a complex number, then the shift, from every frame to the next. */
  moves: Four[];
  /** Middle, height and angle of the robot in every frame. */
  robot: (Four | null)[];
  /** Which frame comes when in the file, and how large it is. */
  order: number[];
  sizes: number[];
};
/** The frames are this much larger than the picture, to have an edge when they are moved. */
const EDGE = 1984 / 1920;

/** Decoded frames kept around the current one. A frame takes up to 8 MB of memory. */
const AHEAD = 9;
const BEHIND = 3;
const DECODERS = 3;
/** Faster than this many frames per tick the film shows whole frames only: the mix could not be seen, and it takes time. */
const FAST = 0.5;
/** After this many ms without scrolling the film settles on a whole frame, which is perfectly sharp. */
const REST = 120;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const ready = new Map<number, ImageBitmap>();
const decoding = new Set<number>();
let frames: (Blob | undefined)[] = [];
let count = 0;
let head: Head | null = null;
let robot: ImageBitmap | null = null;
let context: OffscreenCanvasRenderingContext2D | null = null;
let moment = 0;
let movedAt = 0;
let at = 0;
let speed = 0;
let awake = false;
let stale = false;
let shown = '';

/** Closest decoded frame from `i` in the given direction. */
const closest = (i: number, step: 1 | -1, reach: number) => {
  for (let d = 0; d <= reach; d++) if (ready.has(i + d * step)) return i + d * step;
  return -1;
};

function drawRobot(time: number, cx: number, cy: number) {
  const i = Math.floor(time);
  const from = head?.robot[i];
  const to = head?.robot[Math.min(count - 1, Math.ceil(time))] ?? from;
  if (!robot || !context || !from || !to) return;
  const [x, y, size, angle] = from.map((v, k) => mix(v, to[k], time - i));
  context.globalAlpha = 1;
  context.setTransform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), cx + x, cy + y);
  context.drawImage(robot, -size / 2, -size / 2, size, size);
}

/** The frame, with its fraction, that belongs to the current moment. */
const position = () => {
  const times = head!.times;
  let low = 0;
  let high = count - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (times[middle] <= moment) low = middle;
    else high = middle;
  }
  return low + clamp((moment - times[low]) / (times[high] - times[low]));
};

function draw() {
  if (!context || !head) return;
  const reach = Math.abs(speed) > FAST ? 6 : 2;
  let a = closest(Math.floor(at), -1, reach);
  let b = closest(Math.ceil(at), 1, reach);
  if (a < 0 && b < 0) {
    for (const i of ready.keys()) if (a < 0 || Math.abs(i - at) < Math.abs(a - at)) a = i;
    if (a < 0) return;
  }
  if (a < 0) a = b;
  if (b < 0) b = a;
  if (Math.abs(speed) > FAST) a = b = at - a < b - at ? a : b;
  else if (b - a > 2) b = a;
  const part = a === b ? 0 : (at - a) / (b - a);
  // The robot always moves with the scroll, even while the film behind him goes frame by frame
  const key = `${a} ${b} ${at.toFixed(3)}`;
  if (key === shown) return;
  const { canvas } = context;
  if (canvas.width !== Math.round(head.width / EDGE)) {
    canvas.width = Math.round(head.width / EDGE);
    canvas.height = Math.round(head.height / EDGE);
    context.imageSmoothingQuality = 'low';
  }
  const [cx, cy] = [canvas.width / 2, canvas.height / 2];
  // Frames that are not next to each other have no known motion between them
  const [re, im, dx, dy] = part && b - a === 1 ? head.moves[a] : [1, 0, 0, 0];
  const zoom = Math.hypot(re, im);
  const turn = Math.atan2(im, re);
  const put = (bitmap: ImageBitmap, share: number, alpha: number) => {
    const s = zoom ** share;
    const angle = turn * share;
    context!.globalAlpha = alpha;
    context!.setTransform(s * Math.cos(angle), s * Math.sin(angle), -s * Math.sin(angle), s * Math.cos(angle), cx + dx * share, cy + dy * share);
    context!.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  };
  put(ready.get(a)!, part, 1);
  if (part) put(ready.get(b)!, part - 1, part);
  drawRobot(at, cx, cy);
  if (!shown) postMessage('ready');
  shown = key;
}

function decode() {
  const direction = speed < 0 ? -1 : 1;
  const here = direction > 0 ? Math.floor(at) : Math.ceil(at);
  // Too fast to decode every frame: then every second or fourth one has to do
  const pace = Math.abs(speed);
  const stride = pace > 1.6 ? 4 : pace > 0.7 ? 2 : 1;
  // A frame that is asked for now is seen a few ticks later
  const lead = Math.round(pace * 3);
  for (const [i, bitmap] of ready) {
    const ahead = (i - here) * direction;
    if (ahead > lead + AHEAD * stride + 1 || ahead < -BEHIND * stride) {
      bitmap.close();
      ready.delete(i);
    }
  }
  for (let k = 0; k <= AHEAD && decoding.size < DECODERS; k++) {
    let i = here + (lead + k * stride) * direction;
    i -= i % stride;
    if (i < 0 || i >= count || ready.has(i) || decoding.has(i)) continue;
    let blob = frames[i];
    if (!blob && k === 0) {
      // Not here yet: the closest frame that is stands in
      for (let d = 1; d < 8 && !blob; d++) {
        i = frames[here - d] ? here - d : here + d;
        blob = frames[i];
      }
      if (ready.has(i) || decoding.has(i)) continue;
    }
    if (!blob) continue;
    decoding.add(i);
    createImageBitmap(blob)
      .then((bitmap) => {
        ready.set(i, bitmap);
        stale = true;
        wake();
      })
      .catch(() => {})
      .finally(() => {
        decoding.delete(i);
        decode();
      });
  }
}

function tick() {
  let target = position();
  if (performance.now() - movedAt > REST) target = Math.round(target);
  const gap = target - at;
  // The page's own scroll is smooth already, this only rounds off the steps of a rough wheel
  const move = Math.abs(gap) < 0.004 || Math.abs(gap) > 40 ? gap : gap * 0.35;
  at += move;
  speed = speed * 0.6 + move * 0.4;
  if (move || stale) {
    stale = false;
    decode();
    draw();
  }
  const settled = !move && !stale && performance.now() - movedAt > REST;
  if (settled) {
    awake = false;
    speed = Math.sign(speed) * 0.01;
  } else next();
}

const next = () => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick);
  else setTimeout(tick, 16);
};
function wake() {
  if (awake || !count) return;
  awake = true;
  next();
}

async function load(url: string) {
  const response = await fetch(url);
  const reader = response.body?.getReader();
  if (!response.ok || !reader) return;
  let data = new Uint8Array(1 << 20);
  let filled = 0;
  let start = 0;
  let arrived = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (filled + value.length > data.length) {
      const larger = new Uint8Array(Math.max(filled + value.length, data.length * 2));
      larger.set(data.subarray(0, filled));
      data = larger;
    }
    data.set(value, filled);
    filled += value.length;
    if (!head) {
      // The size of the head, the head as JSON, then the frames
      if (filled < 4) continue;
      start = 4 + new DataView(data.buffer).getUint32(0, true);
      if (filled < start) continue;
      head = JSON.parse(new TextDecoder().decode(data.subarray(4, start))) as Head;
      count = head.times.length;
      frames = new Array(count);
      at = position();
    }
    const before = arrived;
    while (arrived < count && filled >= start + head.sizes[arrived]) {
      const end = start + head.sizes[arrived];
      frames[head.order[arrived++]] = new Blob([data.slice(start, end)], { type: 'image/webp' });
      start = end;
    }
    if (arrived > before) {
      stale = true;
      wake();
    }
  }
}

addEventListener('message', ({ data }: MessageEvent<FilmMessage>) => {
  if ('moment' in data) {
    moment = data.moment;
    movedAt = performance.now();
    wake();
  } else {
    context = data.canvas.getContext('2d', { alpha: false });
    load(data.url).catch(() => {});
    fetch(data.robot)
      .then((response) => response.blob())
      .then(createImageBitmap)
      .then((bitmap) => {
        robot = bitmap;
      })
      .catch(() => {});
  }
});
