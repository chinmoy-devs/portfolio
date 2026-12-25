/**
 * Plays the scroll film away from the page's own thread, so scrolling never waits for a picture.
 * The film is a file of WebP frames made by tools/film. Between two frames it shows a mix of both,
 * each moved along with the camera, so the film follows every pixel of scroll. The robot is not
 * part of the frames: he is drawn on top, so that he stays sharp while he flies. The hands of the clock
 * on the wall are drawn too, and show the time in Bangladesh. Where the film stands still, the room goes on living:
 * a loop of the pieces that move (steam, leaves, screens) is laid over the frame.
 *
 * Every film comes twice. The light copy is there within a moment and is quick to decode, so something
 * can always move; the large frames take its place as soon as they are there.
 */
export type FilmMessage =
  /** `ahead`: the clips that may be asked for. Their light copies are fetched early. */
  | { canvas: OffscreenCanvas; url: string; robot: string; idle: string; ahead: string[] }
  | { moment: number }
  /** Size of the canvas in its own pixels, and how many of them a film pixel gets: see filmView. */
  | { size: readonly [number, number]; zoom: number }
  /** Fetches a clip that is likely to be asked for. */
  | { warm: string }
  /** Plays a clip on top of the film, or (null) runs it back to where it began. */
  | { clip: string | null }
  /** Another film is on its way: keeps the picture, and stops all work so that the other one gets the computer. */
  | { freeze: true };
/** `ready`: the film shows, until the page says `loading`. `arrived`: the clip's camera has reached the thing. `closed`: the film is back. */
export type FilmEvent = 'loading' | 'ready' | 'started' | 'arrived' | 'closed';

type Four = [number, number, number, number];
/** The middle of the clock, the way to 3 and to 12 o'clock, and how many turns the hands are ahead of the time. */
type Clock = [number, number, number, number, number, number, number];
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
  clock?: (Clock | null)[];
  /** Which frame comes when in the file, and how large it is. */
  order: number[];
  sizes: number[];
  /** In the light copy: where every large frame is in its file, and how long it is. */
  at?: number[];
  long?: number[];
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
  clock?: (Clock | null)[];
  order?: number[];
  sizes: number[];
};
/** What goes on while the film rests on `frame`: every picture holds the `pieces` that change, side by side. */
type IdleHead = {
  width: number;
  height: number;
  frame: number;
  /** Left, top, width and height in the film, then left and top in the picture. */
  pieces: [number, number, number, number, number, number][];
  sizes: number[];
};
/** The frames are this much larger than the picture, to have an edge when they are moved. */
const EDGE = 1984 / 1920;

/** Decoded frames kept around the current one. A frame takes up to 8 MB of memory. */
const AHEAD = 9;
const BEHIND = 3;
const DECODERS = 3;
/** The same for the light copies, which take half a MB. */
const LIGHT_AHEAD = 24;
const LIGHT_BEHIND = 8;
/** Faster than this many frames per tick the film shows whole frames only: the mix could not be seen, and it takes time. */
const FAST = 0.5;
/** After this many ms without scrolling the film settles on a whole frame, which is perfectly sharp. */
const REST = 90;

/** Length of a clip's opening, its way back and one round of the part that repeats, in ms. */
const OPENING = 1700;
const RETURN = 800;
const ROUND = 2400;

/** Pictures of the loop in a second, and how often it is drawn. */
const IDLE_PACE = 12;
const IDLE_STEPS = 30;
/** Nothing moves at the rim of a piece, and the one next to it shines through there. */
const RIM = 3;
/** How long the loop takes to go when the film moves on, in ms. */
const IDLE_END = 130;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const ready = new Map<number, ImageBitmap>();
const decoding = new Set<number>();
const frames: (Blob | undefined)[] = [];
const lights = new Map<number, ImageBitmap>();
const lighting = new Set<number>();
const lightFrames: (Blob | undefined)[] = [];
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

/** The best picture there is of a frame. */
const picture = (i: number) => ready.get(i) ?? lights.get(i);

/** Closest decoded frame from `i` in the given direction. */
const closest = (i: number, step: 1 | -1, reach: number) => {
  for (let d = 0; d <= reach; d++) if (picture(i + d * step)) return i + d * step;
  return -1;
};

/** Where a point of a frame goes when the frame is carried along by a share of its move. */
function carry([re, im, dx, dy]: Four, share: number) {
  const s = Math.hypot(re, im) ** share;
  const angle = Math.atan2(im, re) * share;
  return [s * Math.cos(angle), s * Math.sin(angle), dx * share, dy * share] as const;
}

/** Draws the hands of the clock of a frame, which is carried along like its picture. */
function drawClock(clock: Clock | null | undefined, move: Four, share: number, cx: number, cy: number) {
  if (!clock || !context) return;
  const [x, y, ax, ay, bx, by, ahead] = clock;
  const [c, s, dx, dy] = carry(move, share);
  // It hangs in Bangladesh (GMT+6), and shows the same time as the card of the clock
  const now = new Date(Date.now() + 6 * 3600000);
  const second = now.getUTCSeconds();
  const minute = now.getUTCMinutes() + second / 60;
  const hands = [
    [now.getUTCHours() / 12 + minute / 720 + ahead, 0.5, 0.034, '#17181b'],
    [minute / 60 + ahead * 4, 0.78, 0.024, '#17181b'],
    [second / 60 + ahead * 6, 0.84, 0.0085, '#a53326'],
  ] as const;
  const frame = () => {
    context!.setTransform(zoom * c, zoom * s, -zoom * s, zoom * c, cx + dx * zoom, cy + dy * zoom);
    context!.transform(ax, ay, bx, by, x, y);
  };
  for (const [turns, long, half, colour] of hands)
    for (const shadow of [true, false]) {
      frame();
      if (shadow) context.translate(-0.03, -0.02);
      context.rotate(-turns * Math.PI * 2);
      context.globalAlpha = shadow ? 0.2 : 1;
      context.fillStyle = shadow ? '#000' : colour;
      context.beginPath();
      context.moveTo(-half, -0.16);
      context.lineTo(half, -0.16);
      context.lineTo(half * 0.6, long);
      context.lineTo(-half * 0.6, long);
      context.fill();
    }
  frame();
  context.globalAlpha = 1;
  context.fillStyle = '#a53326';
  context.beginPath();
  context.arc(0, 0, 0.042, 0, Math.PI * 2);
  context.fill();
}

/* ---------- What goes on while the film stands still ---------- */
let idle: IdleHead | null = null;
const idleFrames: Blob[] = [];
const idlePictures = new Map<number, ImageBitmap>();
const idleOpening = new Set<number>();
/** Where the loop is, in pictures. */
let beat = 0;
/** How much of the loop there is: it goes when the film moves on. */
let life = 0;
/** The robot floats a little while he waits: how much, and since when. */
let calm = 0;
let calmSince = 0;
let idleClock = 0;

/** The film rests on the frame that has a loop, and all of it is there. */
const lively = () => !!idle && at === idle.frame && idleFrames.length === idle.sizes.length && ready.has(idle.frame);

/** The next moment of the loop. */
function live(resting: boolean) {
  const time = performance.now();
  const passed = Math.min(50, time - idleClock);
  idleClock = time;
  if (resting && !calm) calmSince = time;
  calm = clamp(calm + (resting ? passed / 1200 : -passed / 300));
  if (!idle) return;
  const n = idle.sizes.length;
  if (resting && lively()) {
    life = 1;
    let next = beat + (passed * IDLE_PACE) / 1000;
    while (next > beat && !idlePictures.has(Math.ceil(next) % n)) next = Math.ceil(next) - 1;
    beat = Math.max(beat, next);
  } else {
    life = Math.max(0, life - passed / IDLE_END);
    if (!life && beat) endLoop();
  }
  if (!life) return;
  const here = Math.floor(beat);
  const wanted = Array.from({ length: 7 }, (_, k) => (here + k) % n);
  sweep(idlePictures, (i) => wanted.includes(i));
  for (const i of wanted) if (idleOpening.size < 2) start(i, idleFrames, idlePictures, idleOpening);
}
/** The next time the loop begins where it began: there it looks like the film. */
function endLoop() {
  beat = life = 0;
  sweep(idlePictures, () => false);
}
const step = () => Math.round((beat * IDLE_STEPS) / IDLE_PACE) / (IDLE_STEPS / IDLE_PACE);

/** Lays the loop over a frame. `moves`: how far the camera has gone since the frame it belongs to. */
function drawLoop(moves: (readonly [Four, number])[], cx: number, cy: number) {
  if (!idle || !life || !context) return;
  const now = step();
  const n = idle.sizes.length;
  const from = Math.floor(now);
  context.setTransform(zoom, 0, 0, zoom, cx, cy);
  for (const [move, share] of moves.toReversed()) {
    const [c, s, dx, dy] = carry(move, share);
    context.transform(c, s, -s, c, dx, dy);
  }
  for (const [i, alpha] of [[from, 1], [from + 1, now - from]]) {
    const picture = idlePictures.get(i % n);
    if (!picture || !alpha) continue;
    context.globalAlpha = alpha * life;
    for (const [x, y, w, h, u, v] of idle.pieces)
      context.drawImage(picture, u + RIM, v + RIM, w - 2 * RIM, h - 2 * RIM, x + RIM - idle.width / 2, y + RIM - idle.height / 2, w - 2 * RIM, h - 2 * RIM);
  }
}

/** Draws the robot between two of his places. */
function drawRobot(from: Four | null | undefined, next: Four | null | undefined, part: number, cx: number, cy: number) {
  const to = next ?? from;
  if (!robots.length || !context || !from || !to) return;
  const [x, up, tall, lean] = from.map((v, k) => mix(v, to[k], part));
  const time = (performance.now() - calmSince) / 1000;
  const y = up + Math.sin(time * 1.7) * tall * 0.022 * calm;
  const angle = lean + Math.sin(time * 1.1) * 0.035 * calm;
  context.globalAlpha = 1;
  const [c, s] = [zoom * Math.cos(angle), zoom * Math.sin(angle)];
  context.setTransform(c, s, -s, c, cx + x * zoom, cy + y * zoom);
  const robot = robots.findLast((one) => one.height >= tall * zoom) ?? robots[0];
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
let zoom = 1;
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
function put(bitmap: ImageBitmap, move: Four, share: number, alpha: number, cx: number, cy: number, width: number) {
  const [c, s, x, y] = carry(move, share);
  const height = (bitmap.height * width) / bitmap.width;
  context!.globalAlpha = alpha;
  context!.setTransform(zoom * c, zoom * s, -zoom * s, zoom * c, cx + x * zoom, cy + y * zoom);
  context!.drawImage(bitmap, -width / 2, -height / 2, width, height);
}

function draw() {
  if (!context || !head) return;
  const reach = Math.abs(speed) > FAST ? 6 : 2;
  let a = closest(Math.floor(at), -1, reach);
  let b = closest(Math.ceil(at), 1, reach);
  if (a < 0 && b < 0) {
    for (const i of [...ready.keys(), ...lights.keys()]) if (a < 0 || Math.abs(i - at) < Math.abs(a - at)) a = i;
    if (a < 0) return;
  }
  if (a < 0) a = b;
  if (b < 0) b = a;
  // While the film is still arriving there are gaps: a mix across one would show every line twice
  if (Math.abs(speed) > FAST || b - a > 1) a = b = at - a < b - at ? a : b;
  const part = a === b ? 0 : (at - a) / (b - a);
  // The robot always moves with the scroll, even while the film behind him goes frame by frame
  const time = head.clock?.[a] ? Math.floor(Date.now() / 1000) : 0;
  const pulse = life ? step() : calm ? Math.floor((performance.now() * IDLE_STEPS) / 1000) : 0;
  const key = `${a} ${b} ${ready.has(a)} ${ready.has(b)} ${at.toFixed(3)} ${time} ${pulse}`;
  if (key === shown) return;
  const [cx, cy] = fit(head);
  const move: Four = part ? head.moves[a] : STILL;
  put(picture(a)!, move, part, 1, cx, cy, head.width);
  // Two frames together are softer than one, so the change from one to the next is kept short
  const blend = clamp((part - 0.3) / 0.4);
  if (blend) put(picture(b)!, move, part - 1, blend, cx, cy, head.width);
  // The hands belong to the picture that shows most
  const most = blend < 0.5 ? a : b;
  if (idle && Math.abs(at - idle.frame) < 1) drawLoop(at < idle.frame ? [[head.moves[a], at - idle.frame]] : [[move, part]], cx, cy);
  drawClock(head.clock?.[most], move, most === a ? part : part - 1, cx, cy);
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
  sweep(ready, (i) => within((i - here) * direction, BEHIND * stride, lead + AHEAD * stride + 1));
  sweep(lights, (i) => within((i - here) * direction, LIGHT_BEHIND, lead + LIGHT_AHEAD));
  for (let k = 0; k <= LIGHT_AHEAD && lighting.size < DECODERS; k++) start(here + k * direction, lightFrames, lights, lighting);
  for (let k = 0; k <= AHEAD && decoding.size < DECODERS; k++) {
    const i = here + (lead + k * stride) * direction;
    start(i - (i % stride), frames, ready, decoding);
  }
}
const within = (ahead: number, behind: number, front: number) => ahead >= -behind && ahead <= front;

function sweep(pictures: Map<number, ImageBitmap>, keep: (i: number) => boolean) {
  for (const [i, bitmap] of pictures)
    if (!keep(i)) {
      bitmap.close();
      pictures.delete(i);
    }
}

function start(i: number, blobs: (Blob | undefined)[], pictures: Map<number, ImageBitmap>, busy: Set<number>) {
  const blob = blobs[i];
  if (!blob || pictures.has(i) || busy.has(i)) return;
  busy.add(i);
  createImageBitmap(blob)
    .then((bitmap) => {
      pictures.set(i, bitmap);
      stale = true;
      wake();
    })
    .catch(() => {})
    .finally(() => {
      busy.delete(i);
      decode();
    });
}

/* ---------- Clips: what happens when something in the room is clicked ---------- */
type Clip = {
  url: string;
  head: ClipHead | null;
  frames: Blob[];
  light: Blob[];
  /** The light copy is complete, or there is none. */
  set: boolean;
  /** The large frames are being fetched. */
  large: boolean;
  failed: boolean;
};
const clips = new Map<string, Clip>();
let clip: Clip | null = null;
/** Decoded frames of the clip that plays, and those of its light copy. */
const pictures = new Map<number, ImageBitmap>();
const opening = new Set<number>();
const lightPictures = new Map<number, ImageBitmap>();
const lightOpening = new Set<number>();
/** Where the clip is, in frames. Past `open` it counts on without end. */
let place = 0;
let closing = false;
let arrived = false;
let clock = 0;
/** The patch that was on screen when the way back began, and how much of it is left. */
let rest = -1;
let left = 0;
/** How far the large picture has faded in over the light one. */
let sharpness = 0;
/** All large frames of the flight were there when it began. If not, it is flown with the light ones: a mix would flicker. */
let fine = false;

/** Fetches the light copy of a clip. */
function lightClip(url: string) {
  const known = clips.get(url);
  if (known && !known.failed) return known;
  const made: Clip = { url, head: null, frames: [], light: [], set: false, large: false, failed: false };
  clips.set(url, made);
  read<ClipHead>(
    lightOf(url),
    (value) => (made.head = value),
    (i, blob) => (made.light[i] = blob),
    url
  )
    .catch(() => {})
    .finally(() => (made.set = true));
  return made;
}

/** Fetches all of a clip. */
function fetchClip(url: string) {
  const made = lightClip(url);
  if (made.large) return made;
  made.large = true;
  let order: number[] | undefined;
  // The light copy is enough to begin with, so it comes first
  whenSet(made, () =>
    read<ClipHead>(
      url,
      (value) => {
        made.head = value;
        order = value.order;
      },
      (i, blob) => (made.frames[order?.[i] ?? i] = blob),
      url
    ).catch(() => {
      made.large = false;
      made.failed = !made.light.length;
    })
  );
  return made;
}

/** Number of the frame at a place, once the part that repeats has begun. */
const looped = (i: number, { open, sizes }: ClipHead) => (i <= open ? i : open + ((i - open) % (sizes.length - open)));

/** All frames from `a` up to `b` have arrived. */
const has = (blobs: Blob[], a: number, b: number) => {
  for (let i = a; i < b; i++) if (!blobs[i]) return false;
  return true;
};

function decodeClip(now: Clip, info: ClipHead) {
  const here = Math.floor(place);
  const wanted = new Set<number>();
  if (rest >= 0) wanted.add(rest);
  if (place > info.fly - 12) wanted.add(info.open);
  for (let k = closing ? -7 : 0; k <= (closing ? 1 : 7); k++) if (here + k >= 0) wanted.add(looped(here + k, info));
  const take = (blobs: Blob[], into: Map<number, ImageBitmap>, busy: Set<number>, skip = (i: number) => i < 0) => {
    sweep(into, (i) => wanted.has(i));
    for (const i of closing ? [...wanted].reverse() : wanted) {
      if (busy.size >= DECODERS) break;
      const blob = blobs[i];
      if (!blob || into.has(i) || busy.has(i) || skip(i)) continue;
      busy.add(i);
      createImageBitmap(blob)
        .then((bitmap) => {
          if (clip === now) into.set(i, bitmap);
          else bitmap.close();
        })
        .catch(() => {})
        .finally(() => busy.delete(i));
    }
  };
  take(now.light, lightPictures, lightOpening);
  take(now.frames, pictures, opening, (i) => !fine && i < info.fly);
}

/** The large picture of a frame from after the flight is complete: it is a piece on top of the frame that ends the opening. */
const complete = (n: number, info: ClipHead) => pictures.has(info.open) && pictures.has(n);

function drawClip(info: ClipHead, passed: number) {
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
    if (ground) put(base, STILL, 0, alpha, cx, cy, info.width);
    context!.globalAlpha = alpha;
    context!.setTransform(zoom, 0, 0, zoom, cx - (info.width / 2) * zoom, cy - (info.height / 2) * zoom);
    const piece = pictures.get(n);
    if (n === info.open) {
      if (!ground) context!.drawImage(base, x, y, w, h, x, y, w, h);
    } else if (piece) context!.drawImage(piece, x, y);
  };
  if (i >= info.fly) {
    const light = lightPictures.get(a);
    const whole = complete(a, info);
    sharpness = !whole ? 0 : light ? Math.min(1, sharpness + passed / 160) : 1;
    if (light && sharpness < 1) put(light, STILL, 0, 1, cx, cy, info.width);
    if (whole) {
      still(a, sharpness);
      if (part > 0.01 && complete(b, info) && !(info.fast && i >= info.open)) still(b, part * sharpness, false);
      if (rest >= 0 && left > 0) still(rest, left, false);
    }
  } else {
    sharpness = 0;
    const from = pictures.get(a) ?? lightPictures.get(a);
    const to = pictures.get(b) ?? lightPictures.get(b);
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
        if (b >= info.fly && complete(b, info)) still(b, part);
        else if (to && (b < info.fly || lightPictures.has(b))) put(b < info.fly ? to : lightPictures.get(b)!, move, part - 1, part, cx, cy, info.width);
      }
    }
  }
  if (i < info.fly - 1) drawLoop([...info.moves.slice(0, i).map((move) => [move, 1] as const), [info.moves[i] ?? STILL, part]], cx, cy);
  // The way to the next frame is only known during the flight
  const flying = i < info.fly - 1;
  const second = part >= 0.5;
  drawClock(info.clock?.[second ? b : a], flying ? info.moves[a] : STILL, second ? part - 1 : part, cx, cy);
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
    sweep(pictures, () => false);
    sweep(lightPictures, () => false);
    first = null;
    if (head) at = Math.round(position());
    endLoop();
    if (shown) shown = ' ';
    stale = true;
    say(closing ? 'closed' : 'arrived');
    return;
  }
  /** Meanwhile the room goes on. */
  const linger = () => {
    live(!!head);
    draw();
  };
  if (!info) return linger();
  if (place === 0 && !closing) {
    // The flight begins once it can be flown without a stop
    fine = has(now.frames, 0, info.fly);
    if (!fine && !has(now.light, 0, info.open + 1) && !(now.set && !now.light.length && has(now.frames, info.open, info.sizes.length))) return linger();
    if (!now.light.length) fine = true;
  }
  live(false);
  decodeClip(now, info);
  const have = (i: number) => {
    const n = looped(i, info);
    if (n <= info.open && lightPictures.has(n)) return true;
    // What repeats begins when all of it is there
    return n < info.fly ? pictures.has(n) : complete(n, info) && (n <= info.open || has(now.frames, info.open, info.sizes.length));
  };
  if (closing) {
    left = Math.max(0, left - passed / 200);
    if (!left) rest = -1;
    const next = Math.max(0, place - (passed * info.open) / RETURN);
    // A frame that is late is left out rather than waited for
    if (have(Math.floor(next)) || opening.size + lightOpening.size === 0 || place - next > 3) place = next;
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
  if (have(Math.floor(place))) drawClip(info, passed);
}

function setClip(url: string | null) {
  if (url) {
    first = url;
    rush();
    clip = fetchClip(url);
    place = left = 0;
    rest = -1;
    closing = arrived = false;
    sharpness = 0;
    sweep(pictures, () => false);
    sweep(lightPictures, () => false);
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
let ticking: ReturnType<typeof setTimeout> | undefined;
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
  const resting = !move && performance.now() - movedAt > REST;
  live(resting && at === idle?.frame);
  if (move || stale) {
    stale = false;
    decode();
    draw();
  } else if (life || calm) draw();
  const settled = resting && !stale && !life && !calm;
  if (settled) {
    fetchFrame(at);
    awake = false;
    // The clock on the wall goes on
    clearTimeout(ticking);
    if (head!.clock?.[at]) ticking = setTimeout(() => ((stale = true), wake()), 1010 - (Date.now() % 1000));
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
const lightOf = (url: string) => url.replace('.film', '-small.film');

/** The clip that was asked for. It is fetched before everything else. */
let first: string | null = null;

/**
 * One download at a time, in portions of well under a second, so that the line is soon free for a click. The clip that was asked
 * for goes first, then the light copies, then the large frames. A portion is never broken off: with that, the next download
 * was measured to stand still for up to 17 seconds.
 */
let portion = 1 << 19;
let busy = false;
/** Downloads that a click waits for, on their way beside the line. */
let rushing = 0;
const line: { url: string; name: string; go: (inLine: boolean) => void }[] = [];
const rank = ({ url, name }: { url: string; name: string }) => (name === first ? 0 : url.endsWith('-small.film') ? 1 : 2);
function serve() {
  if (busy || rushing || !line.length) return;
  const one = line.reduce((best, other) => (rank(other) < rank(best) ? other : best));
  line.splice(line.indexOf(one), 1);
  busy = true;
  one.go(true);
}
/** False: it need not wait, a click asks for it. */
const turn = (url: string, name: string) =>
  new Promise<boolean>((go) => {
    line.push({ url, name, go });
    if (urgent(url, name)) rush();
    else serve();
  });
/** What a click waits for comes in one go, and does not stand in line. */
const urgent = (url: string, name: string) => name === first && url.endsWith('-small.film');
function rush() {
  const at = line.findIndex(({ url, name }) => urgent(url, name));
  if (at < 0) return;
  rushing++;
  line.splice(at, 1)[0].go(false);
}

/** The bytes of a file, piece by piece. */
async function* pour(url: string, name: string) {
  let got = 0;
  let whole = Infinity;
  while (got < whole) {
    const inLine = await turn(url, name);
    try {
      const from = got;
      const began = performance.now();
      const response = await fetch(url, {
        headers: { range: `bytes=${from}-${inLine ? from + portion - 1 : ''}` },
        signal: downloads.signal,
        priority: name === first ? 'high' : 'auto',
      });
      if (from && response.status === 416) return;
      const reader = response.body?.getReader();
      if (!response.ok || !reader) throw new Error(`No film at ${url}`);
      const part = response.status === 206;
      if (part) whole = Number(response.headers.get('content-range')?.split('/')[1]) || Infinity;
      // A server that does not know ranges sends all of it: what is known already is left out
      let skip = part ? 0 : from;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const piece = value.subarray(Math.min(skip, value.length));
        skip -= value.length - piece.length;
        got += piece.length;
        if (piece.length) yield piece;
      }
      if (!part) return;
      if (inLine && got - from >= portion) portion = Math.round(Math.min(1 << 21, Math.max(1 << 17, ((got - from) / (performance.now() - began)) * 600)));
    } finally {
      if (inLine) busy = false;
      else rushing--;
      // Its own next portion stands in line before the choice is made
      queueMicrotask(serve);
    }
  }
}

/** The large frame the film rests on, when it has not come yet: fetched alone, out of its turn. */
const asked = new Set<number>();
let film = '';
function fetchFrame(i: number) {
  const from = head?.at?.[i];
  if (from === undefined || frames[i] || asked.has(i)) return;
  asked.add(i);
  fetch(film, { headers: { range: `bytes=${from}-${from + head!.long![i] - 1}` }, signal: downloads.signal, priority: 'high' })
    .then(async (response) => {
      if (response.status !== 206) return response.body?.cancel();
      frames[i] ??= new Blob([await response.arrayBuffer()], { type: 'image/webp' });
      stale = true;
      wake();
    })
    .catch(() => asked.delete(i));
}

async function read<T extends { sizes: number[] }>(url: string, onHead: (head: T) => void, onFrame: (i: number, frame: Blob) => void, name = url) {
  let data = new Uint8Array(1 << 20);
  let filled = 0;
  let start = 0;
  let done = 0;
  let info: T | null = null;
  for await (const value of pour(url, name)) {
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

/** Loads the film: the light copy, then the large frames next to the light copies of the clips. */
async function load(url: string, loop: string, ahead: string[]) {
  film = url;
  const begin = (value: Head) => {
    if (head) return;
    head = value;
    count = head.times.length;
    at = position();
  };
  const put = (into: (Blob | undefined)[]) => {
    let order: number[] = [];
    return [
      (value: Head) => {
        begin(value);
        order = value.order;
      },
      (i: number, frame: Blob) => {
        into[order[i]] ??= frame;
        stale = true;
        wake();
      },
    ] as const;
  };
  await read<Head>(lightOf(url), ...put(lightFrames)).catch(() => {});
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!saving)
    await read<IdleHead>(
      loop,
      (value) => (idle = value),
      (i, frame) => {
        idleFrames[i] = frame;
        if (i + 1 === idle!.sizes.length) wake();
      }
    ).catch(() => (idle = null));
  // The light copies of the clips come before the large frames: a click must not wait. The frame the film rests on is fetched alone.
  // With data saving on, that is the only large one
  if (!saving && head) for (const one of ahead) await new Promise<void>((done) => whenSet(lightClip(one), done));
  if (!saving || !head) read<Head>(url, ...put(frames)).catch(() => {});
}
const whenSet = (one: Clip, done: () => void) => (one.set ? done() : setTimeout(whenSet, 60, one, done));

addEventListener('message', ({ data }: MessageEvent<FilmMessage>) => {
  if ('moment' in data) {
    moment = data.moment;
    movedAt = performance.now();
    wake();
  } else if ('size' in data) {
    size = data.size;
    zoom = data.zoom;
    if (shown) shown = ' ';
    stale = true;
    wake();
  } else if ('freeze' in data) downloads.abort();
  else if ('warm' in data) fetchClip(data.warm);
  else if ('clip' in data) setClip(data.clip);
  else {
    context = data.canvas.getContext('2d', { alpha: false });
    load(data.url, data.idle, data.ahead);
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
