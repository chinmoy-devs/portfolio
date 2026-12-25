/**
 * Plays the scroll film away from the page's own thread, so scrolling never waits for a picture.
 * The film is a file of WebP frames made by tools/film. Between two frames it shows a mix of both,
 * each moved along with the camera, so the film follows every pixel of scroll. The robot is not
 * part of the frames: he is drawn on top, so that he stays sharp while he flies.
 */
export type FilmMessage =
  | { canvas: OffscreenCanvas; url: string; robot: string }
  | { moment: number }
  /** Size of the canvas in its own pixels: see filmView. */
  | { size: readonly [number, number] }
  /** Fetches a clip that is likely to be asked for. */
  | { warm: string }
  /** Plays a clip on top of the film, or (null) runs it back to where it began. */
  | { clip: string | null }
  /** Another film is on its way: keeps the picture, and stops all work so that the other one gets the computer. */
  | { freeze: true };
/** `ready`: the film shows, until the page says `loading`. `arrived`: the clip's camera has reached the thing. `closed`: the film is back. */
export type FilmEvent = 'loading' | 'ready' | 'started' | 'arrived' | 'closed';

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
/** The start of a clip file. The camera flies for `fly` frames; everything after that is a patch on frame `open`. */
type ClipHead = {
  width: number;
  height: number;
  fly: number;
  /** The frame that ends the opening. The ones after it repeat for ever. */
  open: number;
  /** What moves in the part that repeats is too fast for a mix of two frames. */
  fast?: boolean;
  /** Left, top, width and height of the patches. */
  patch: Four;
  moves: Four[];
  robot: (Four | null)[];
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
const REST = 90;

/** Length of a clip's opening, its way back and one round of the part that repeats, in ms. */
const OPENING = 1700;
const RETURN = 800;
const ROUND = 2400;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const ready = new Map<number, ImageBitmap>();
const decoding = new Set<number>();
let frames: (Blob | undefined)[] = [];
let count = 0;
let head: Head | null = null;
/** The robot in several sizes, the largest first: making him smaller well takes too long to do in every picture. */
let robots: ImageBitmap[] = [];
let context: OffscreenCanvasRenderingContext2D | null = null;
let moment = 0;
let movedAt = 0;
let at = 0;
let speed = 0;
let awake = false;
let stale = false;
let shown = '';

const say = (event: FilmEvent) => postMessage(event);

/** Closest decoded frame from `i` in the given direction. */
const closest = (i: number, step: 1 | -1, reach: number) => {
  for (let d = 0; d <= reach; d++) if (ready.has(i + d * step)) return i + d * step;
  return -1;
};

/** Draws the robot between two of his places. */
function drawRobot(from: Four | null | undefined, next: Four | null | undefined, part: number, cx: number, cy: number) {
  const to = next ?? from;
  if (!robots.length || !context || !from || !to) return;
  const [x, y, tall, angle] = from.map((v, k) => mix(v, to[k], part));
  context.globalAlpha = 1;
  context.setTransform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), cx + x, cy + y);
  const robot = robots.findLast((one) => one.height >= tall) ?? robots[0];
  context.drawImage(robot, -tall / 2, -tall / 2, tall, tall);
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

const STILL: Four = [1, 0, 0, 0];

let size: readonly [number, number] | null = null;
/** Gives the canvas its size and returns the middle, on a whole pixel: a frame that rests is copied one to one. */
function fit({ width, height }: { width: number; height: number }) {
  const { canvas } = context!;
  const [w, h] = size ?? [Math.round(width / EDGE), Math.round(height / EDGE)];
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return [Math.floor(w / 2), Math.floor(h / 2)];
}

/** Draws a frame, carried along with the camera by a share of its `move` to the next frame. */
function put(bitmap: ImageBitmap, [re, im, dx, dy]: Four, share: number, alpha: number, cx: number, cy: number, width = bitmap.width) {
  const s = Math.hypot(re, im) ** share;
  const angle = Math.atan2(im, re) * share;
  const height = (bitmap.height * width) / bitmap.width;
  context!.globalAlpha = alpha;
  context!.setTransform(s * Math.cos(angle), s * Math.sin(angle), -s * Math.sin(angle), s * Math.cos(angle), cx + dx * share, cy + dy * share);
  context!.drawImage(bitmap, -width / 2, -height / 2, width, height);
}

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
  // While the film is still arriving there are gaps: a mix across one would show every line twice
  if (Math.abs(speed) > FAST || b - a > 1) a = b = at - a < b - at ? a : b;
  const part = a === b ? 0 : (at - a) / (b - a);
  // The robot always moves with the scroll, even while the film behind him goes frame by frame
  const key = `${a} ${b} ${at.toFixed(3)}`;
  if (key === shown) return;
  const [cx, cy] = fit(head);
  const move: Four = part ? head.moves[a] : STILL;
  put(ready.get(a)!, move, part, 1, cx, cy);
  // Two frames together are softer than one, so the change from one to the next is kept short
  const blend = clamp((part - 0.3) / 0.4);
  if (blend) put(ready.get(b)!, move, part - 1, blend, cx, cy);
  const i = Math.floor(at);
  drawRobot(head.robot[i], head.robot[Math.min(count - 1, i + 1)], at - i, cx, cy);
  if (!shown) say('ready');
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

/* ---------- Clips: what happens when something in the room is clicked ---------- */
type Clip = { head: ClipHead | null; frames: Blob[]; failed: boolean };
const clips = new Map<string, Clip>();
let clip: Clip | null = null;
/** Decoded frames of the clip that plays. */
const pictures = new Map<number, ImageBitmap>();
const opening = new Set<number>();
/** Where the clip is, in frames. Past `open` it counts on without end. */
let place = 0;
let closing = false;
let arrived = false;
let clock = 0;
/** The patch that was on screen when the way back began, and how much of it is left. */
let rest = -1;
let left = 0;

function fetchClip(url: string) {
  const known = clips.get(url);
  if (known && !known.failed) return known;
  const made: Clip = { head: null, frames: [], failed: false };
  clips.set(url, made);
  read<ClipHead>(
    url,
    (value) => (made.head = value),
    (i, blob) => (made.frames[i] = blob)
  ).catch(() => (made.failed = true));
  return made;
}

/** Number of the frame at a place, once the part that repeats has begun. */
const looped = (i: number, { open, sizes }: ClipHead) => (i <= open ? i : open + ((i - open) % (sizes.length - open)));

function decodeClip(now: Clip, info: ClipHead) {
  const here = Math.floor(place);
  const wanted = new Set<number>();
  if (rest >= 0) wanted.add(rest);
  if (place > info.fly - 12) wanted.add(info.open);
  for (let k = closing ? -7 : 0; k <= (closing ? 1 : 7); k++) if (here + k >= 0) wanted.add(looped(here + k, info));
  for (const [i, bitmap] of pictures)
    if (!wanted.has(i)) {
      bitmap.close();
      pictures.delete(i);
    }
  for (const i of closing ? [...wanted].reverse() : wanted) {
    if (opening.size >= DECODERS) break;
    const blob = now.frames[i];
    if (!blob || pictures.has(i) || opening.has(i)) continue;
    opening.add(i);
    createImageBitmap(blob)
      .then((bitmap) => {
        if (clip === now) pictures.set(i, bitmap);
        else bitmap.close();
      })
      .catch(() => {})
      .finally(() => opening.delete(i));
  }
}

function drawClip(info: ClipHead) {
  if (!context) return;
  const [cx, cy] = fit(info);
  const i = Math.floor(place);
  const part = place - i;
  const a = looped(i, info);
  const b = looped(i + 1, info);
  const [x, y, w, h] = info.patch;
  const base = pictures.get(info.open);
  /** A frame from after the flight: the last one of the opening, with the piece that changed. */
  const still = (n: number, alpha: number, ground = true) => {
    if (!base) return;
    if (ground) put(base, STILL, 0, alpha, cx, cy);
    context!.globalAlpha = alpha;
    context!.setTransform(1, 0, 0, 1, cx - info.width / 2, cy - info.height / 2);
    const piece = pictures.get(n);
    if (n === info.open) {
      if (!ground) context!.drawImage(base, x, y, w, h, x, y, w, h);
    } else if (piece) context!.drawImage(piece, x, y);
  };
  if (i >= info.fly) {
    still(a, 1);
    if (part > 0.01 && !(info.fast && i >= info.open)) still(b, part, false);
    if (rest >= 0 && left > 0) still(rest, left, false);
  } else {
    const from = pictures.get(a);
    const to = pictures.get(b);
    const move = info.moves[a] ?? STILL;
    if (i > 1 && i < info.fly - 4) {
      // Fast: near things move much more than far ones, and a mix of two frames shows them twice.
      // So it is the closer frame alone, carried along, on top of itself to fill the edge
      const near = part < 0.5 || !to ? from : to;
      if (near) {
        put(near, STILL, 0, 1, cx, cy, info.width);
        put(near, move, near === from ? part : part - 1, 1, cx, cy, info.width);
      }
    } else {
      if (from) put(from, move, part, 1, cx, cy, info.width);
      if (part > 0.01) {
        if (b >= info.fly) still(b, part);
        else if (to) put(to, move, part - 1, part, cx, cy, info.width);
      }
    }
  }
  drawRobot(info.robot[a], info.robot[b], part, cx, cy);
}

function tickClip(now: Clip) {
  const time = performance.now();
  const passed = Math.min(50, time - clock);
  clock = time;
  const info = now.head;
  if (now.failed || (closing && place <= 0)) {
    // No clip to show, or back at the start: on with the film
    clip = null;
    for (const bitmap of pictures.values()) bitmap.close();
    pictures.clear();
    if (head) at = position();
    if (shown) shown = ' ';
    stale = true;
    say(closing ? 'closed' : 'arrived');
    return;
  }
  if (!info) return;
  decodeClip(now, info);
  const have = (i: number) => {
    const n = looped(i, info);
    return pictures.has(n) && (n < info.fly || pictures.has(info.open));
  };
  if (closing) {
    left = Math.max(0, left - passed / 200);
    if (!left) rest = -1;
    const next = Math.max(0, place - (passed * info.open) / RETURN);
    // A frame that is late is left out rather than waited for
    if (have(Math.floor(next)) || opening.size === 0 || place - next > 3) place = next;
  } else {
    const pace = place < info.open ? info.open / OPENING : (info.sizes.length - info.open) / ROUND;
    let next = place + passed * pace;
    while (next > place && !have(Math.ceil(next))) next = Math.ceil(next) - 1;
    if (place === 0 && next > 0) say('started');
    place = Math.max(place, next);
    if (!arrived && place >= info.fly - 3) {
      arrived = true;
      say('arrived');
    }
  }
  if (have(Math.floor(place))) drawClip(info);
}

function setClip(url: string | null) {
  if (url) {
    clip = fetchClip(url);
    place = left = 0;
    rest = -1;
    closing = arrived = false;
    for (const bitmap of pictures.values()) bitmap.close();
    pictures.clear();
  } else if (!clip) say('closed');
  else if (!closing) {
    const info = clip.head;
    closing = true;
    if (info && place > info.open) {
      rest = looped(Math.floor(place), info);
      left = 1;
      place = info.open;
    }
  }
  clock = performance.now();
  wake();
}

/* ---------- Every frame of the screen ---------- */
function tick() {
  if (downloads.signal.aborted) return;
  if (clip) {
    tickClip(clip);
    next();
    return;
  }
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

/** Reads a file of tools/film while it arrives: the size of the head, the head as JSON, then the frames. */
const downloads = new AbortController();
async function read<T extends { sizes: number[] }>(url: string, onHead: (head: T) => void, onFrame: (i: number, frame: Blob) => void) {
  const response = await fetch(url, { signal: downloads.signal });
  const reader = response.body?.getReader();
  if (!response.ok || !reader) throw new Error(`No film at ${url}`);
  let data = new Uint8Array(1 << 20);
  let filled = 0;
  let start = 0;
  let done = 0;
  let info: T | null = null;
  for (;;) {
    const { done: ended, value } = await reader.read();
    if (ended) break;
    if (filled + value.length > data.length) {
      const larger = new Uint8Array(Math.max(filled + value.length, data.length * 2));
      larger.set(data.subarray(0, filled));
      data = larger;
    }
    data.set(value, filled);
    filled += value.length;
    if (!info) {
      if (filled < 4) continue;
      start = 4 + new DataView(data.buffer).getUint32(0, true);
      if (filled < start) continue;
      info = JSON.parse(new TextDecoder().decode(data.subarray(4, start))) as T;
      onHead(info);
    }
    while (done < info.sizes.length && filled >= start + info.sizes[done]) {
      const end = start + info.sizes[done];
      onFrame(done++, new Blob([data.slice(start, end)], { type: 'image/webp' }));
      start = end;
    }
  }
}

const load = (url: string) =>
  read<Head>(
    url,
    (value) => {
      head = value;
      count = head.times.length;
      frames = new Array(count);
      at = position();
    },
    (i, frame) => {
      frames[head!.order[i]] = frame;
      stale = true;
      wake();
    }
  );

addEventListener('message', ({ data }: MessageEvent<FilmMessage>) => {
  if ('moment' in data) {
    moment = data.moment;
    movedAt = performance.now();
    wake();
  } else if ('size' in data) {
    size = data.size;
    if (shown) shown = ' ';
    stale = true;
    wake();
  } else if ('freeze' in data) downloads.abort();
  else if ('warm' in data) fetchClip(data.warm);
  else if ('clip' in data) setClip(data.clip);
  else {
    context = data.canvas.getContext('2d', { alpha: false });
    load(data.url).catch(() => {});
    fetch(data.robot)
      .then((response) => response.blob())
      .then(async (blob) => {
        const full = await createImageBitmap(blob);
        const sizes = [];
        for (let tall = full.height * 0.75; tall > 60; tall *= 0.75) sizes.push(Math.round(tall));
        robots = [full, ...(await Promise.all(sizes.map((tall) => createImageBitmap(blob, { resizeWidth: tall, resizeHeight: tall, resizeQuality: 'high' }))))];
        if (shown) shown = ' ';
        stale = true;
        wake();
      })
      .catch(() => {});
  }
});
