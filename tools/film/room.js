// The developer's room. The film: the whole room, then past the sofa and the shelves to the desk and
// into the screen. The clips: the camera flies to one thing and it comes to life (ACTS below).
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { SAVE, TALL, V, W, H, bake, keepBounce, box, camera, clamp, cylinder, film, glow, image, lerp, lit, mat, outlines, paint, path, put, rnd, scene, seg, texture } from '/studio.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cloudy } from '/surfaces.js';

/** Moment of the film at which it stands still and things can be clicked. Known to Hero.tsx and render.mjs. */
const STOP = 0.15;
const TAU = Math.PI * 2;
const BACK = new THREE.Color('#a9c3d6');
const NIGHT = new THREE.Color('#0a1730');
/** The film for the dark theme: the same room at night. */
const DARK = new URLSearchParams(location.search).get('night') === '1' ? 1 : 0;
scene.background = BACK.clone();
const face = await image('/photo.png');
const font = await new FontLoader().loadAsync('/font.json');

const thing = (name, x, y, z, turn = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = turn;
  g.userData.thing = name;
  scene.add(g);
  return g;
};
const group = (parent, x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
const wave = (q, shift = 0) => Math.sin((q + shift) * TAU);
const smooth = (k) => seg(k, 0, 1);
/** Runs past its goal and comes back. */
const spring = (k) => {
  const x = clamp(k) - 1;
  return 1 + 2.7 * x ** 3 + 1.7 * x ** 2;
};
/** Part k of a movement that n things do one after the other. */
const turnOf = (a, i, n, length = 0.5) => clamp((a - (i / n) * (1 - length)) / length);

/* ---------- Pictures ---------- */
// The screens are drawn anew for every moment: `q` runs from 0 to 1, and at 1 everything is as it was at 0
const INK = { word: '#c586c0', know: '#569cd6', text: '#ce9178', kind: '#4ec9b0', call: '#dcdcaa', name: '#9cdcfe', note: '#6a9955', number: '#b5cea8', mark: '#c8c8c8' };
const PIECES = /(\/\*.*|\/\/.*)|('[^']*'?|"[^"]*"?)|\b(import|from|export|return|if|new)\b|\b(const|type|function|void|boolean|string|number|null)\b|\b(\d[\d.]*)\b|\b([A-Z]\w*)\b|\b(\w+)(?=\()|(\w+)|(\s+|[^\w\s])/g;
const KINDS = ['note', 'text', 'word', 'know', 'number', 'kind', 'call', 'name', 'mark'];
const writeCode = (x, line, left, top) => {
  for (const found of line.matchAll(PIECES)) {
    x.fillStyle = INK[KINDS[found.slice(1).findIndex((v) => v !== undefined)]];
    x.fillText(found[0], left, top);
    left += x.measureText(found[0]).width;
  }
  return left;
};
const plate = (x, a, b, c, d, colour, r = 0) => {
  x.fillStyle = colour;
  x.beginPath();
  x.roundRect(a, b, c, d, r);
  x.fill();
};
const say = (x, text, a, b, colour, font) => {
  x.fillStyle = colour;
  if (font) x.font = font;
  x.fillText(text, a, b);
};
const SOURCE = ["import { useEffect, useRef } from 'react';", "import { createRoom } from './room';", '', 'type Props = { night: boolean; onPick: (name: string) => void };', '', '/** A room that comes alive when it is clicked. */', 'export function Room({ night, onPick }: Props) {', '  const canvas = useRef<HTMLCanvasElement>(null);', '', '  useEffect(() => {', '    const room = createRoom(canvas.current, { night });', "    room.on('pick', ({ name }) => onPick(name));"];
const TYPED = ["    const steam = room.add('steam', { from: 'mug' });", '    const tick = (time: number) => {', '      steam.rise(time * 0.4);', '      room.clock.set(new Date());', '      requestAnimationFrame(tick);', '    };', '    tick(0);'];
const AFTER = ['', '    return () => room.destroy();', '  }, [night, onPick]);', '', '  return <canvas ref={canvas} className="room" />;', '}'];
const FILES = [[0, 'v  portfolio'], [1, '>  public'], [1, 'v  src'], [2, 'v  components'], [3, 'Hero.tsx'], [3, 'Room.tsx'], [3, 'Clock.tsx'], [3, 'Steam.tsx'], [2, '>  data'], [2, '>  lib'], [1, 'package.json'], [1, 'README.md'], [1, 'tsconfig.json']];
/** An editor in which a few lines are typed, saved and tested, and taken out again. */
const ideAt = (x, w, h, q) => {
  plate(x, 0, 0, w, h, '#1b1c21');
  x.textBaseline = 'middle';
  // Title, files, tabs
  plate(x, 0, 0, w, 46, '#26272d');
  ['#e0605a', '#d9a741', '#57a85a'].forEach((c, i) => plate(x, 20 + i * 30, 15, 16, 16, c, 8));
  say(x, 'Room.tsx - portfolio', w / 2 - 110, 24, '#9a9ca5', '24px Segoe UI, Arial');
  plate(x, 0, 46, 66, h - 86, '#22232a');
  for (let i = 0; i < 6; i++) plate(x, 19, 76 + i * 66, 28, 28, i ? '#5c5f6a' : '#d8dae0', i % 2 ? 14 : 6);
  plate(x, 66, 46, 330, h - 86, '#202127');
  say(x, 'EXPLORER', 92, 78, '#8b8e98', '20px Segoe UI, Arial');
  FILES.forEach(([deep, text], i) => {
    if (text === 'Room.tsx') plate(x, 66, 98 + i * 38, 330, 38, '#34374a');
    say(x, text, 92 + deep * 24, 118 + i * 38, text === 'Room.tsx' ? '#ffffff' : '#b3b6bf', '24px Segoe UI, Arial');
  });
  plate(x, 396, 46, w - 396, 50, '#22232a');
  plate(x, 396, 46, 230, 50, '#1b1c21');
  plate(x, 396, 46, 230, 3, '#3c8fd8');
  say(x, 'Room.tsx', 428, 73, '#ffffff');
  say(x, 'Clock.tsx', 660, 73, '#858892');
  say(x, 'Steam.tsx', 850, 73, '#858892');
  // How much is typed, and what the terminal says
  const all = TYPED.reduce((sum, line) => sum + line.trim().length, 0);
  const typed = q < 0.94 ? Math.floor(clamp((q - 0.03) / 0.58) * all) : 0;
  const chosen = q > 0.9 && q < 0.94;
  const fresh = [];
  let left = typed;
  for (const line of TYPED) {
    if (left <= 0) break;
    const inside = line.trim();
    fresh.push(line.slice(0, line.length - inside.length) + inside.slice(0, left));
    left -= inside.length;
  }
  const lines = [...SOURCE, ...fresh, ...AFTER];
  const size = 29;
  const step = 37;
  const panel = h - 330;
  x.save();
  x.beginPath();
  x.rect(396, 96, w - 396, panel - 96);
  x.clip();
  x.font = `${size}px Consolas, monospace`;
  lines.forEach((line, i) => {
    const top = 124 + i * step;
    const mine = i >= SOURCE.length && i < SOURCE.length + fresh.length;
    if (chosen && mine) plate(x, 494, top - step / 2, x.measureText(line).width + 14, step, '#264f78');
    const now = i === SOURCE.length - 1 + fresh.length;
    if (now) plate(x, 486, top - step / 2, w - 640, step, '#25262d');
    say(x, String(i + 1).padStart(3), 416, top, now ? '#d5d7dd' : '#5d606b');
    if (mine) plate(x, 482, top - step / 2, 4, step, '#3f8f5a');
    const end = writeCode(x, line, 498, top);
    if (now && (q * 14) % 1 < 0.6) plate(x, end + 1, top - 17, 3, 34, '#f0f0f0');
  });
  // The whole file, very small
  lines.forEach((line, i) => [...line.matchAll(/\S+/g)].forEach((word, k) => plate(x, w - 130 + word.index * 2.1, 106 + i * 7, word[0].length * 2, 3, Object.values(INK)[(k * 3 + i) % 8] + '99')));
  x.restore();
  // Terminal
  plate(x, 396, panel, w - 396, 2, '#383a42');
  say(x, 'PROBLEMS', 424, panel + 30, '#858892', '20px Segoe UI, Arial');
  say(x, 'OUTPUT', 552, panel + 30, '#858892');
  say(x, 'TERMINAL', 652, panel + 30, '#ffffff');
  plate(x, 652, panel + 46, 96, 2, '#3c8fd8');
  x.font = `${size - 3}px Consolas, monospace`;
  const command = 'npm run test';
  const prompt = panel + 82;
  say(x, 'portfolio', 424, prompt, '#57b3a0');
  say(x, '$', 562, prompt, '#d8dae0');
  if (q < 0.94) say(x, command.slice(0, Math.floor(clamp((q - 0.63) / 0.07) * command.length)), 590, prompt, '#d8dae0');
  [[0.73, '\u2713', '#5fc27e', 'opens every thing in the room', '18 ms'], [0.755, '\u2713', '#5fc27e', 'shows the right time', '4 ms'], [0.78, '\u2713', '#5fc27e', 'lets the coffee steam', '7 ms'], [0.82, 'Tests', '#5fc27e', '    24 passed', '1.31 s']].forEach(([from, mark, colour, text, time], i) => {
    if (q < from || q > 0.94) return;
    const top = prompt + 40 + i * 36;
    say(x, mark, 424, top, colour);
    say(x, text, 458, top, '#c9ccd3');
    say(x, time, 930, top, '#7f828c');
  });
  plate(x, 0, h - 40, w, 40, '#1d5b91');
  say(x, 'main', 24, h - 19, '#e6eef6', '21px Segoe UI, Arial');
  say(x, q > 0.62 || !typed ? 'Saved' : 'Editing', 110, h - 19, '#e6eef6');
  say(x, `Ln ${SOURCE.length + fresh.length}   Spaces: 2   UTF-8   TypeScript React`, w - 500, h - 19, '#e6eef6');
};
/** What the computer is doing: curves that run through the window. */
const graphsAt = (x, w, h, q) => {
  plate(x, 0, 0, w, h, '#15171b');
  x.textBaseline = 'middle';
  plate(x, 0, 0, w, 52, '#22242a');
  say(x, 'System monitor', 24, 27, '#d3d6dc', '26px Segoe UI, Arial');
  const load = (k, i) => 0.5 + 0.2 * Math.sin((k * 2 + i * 0.31) * TAU) + 0.13 * Math.sin((k * 5 + i * 0.17) * TAU) + 0.07 * Math.sin((k * 11 + i * 0.7) * TAU);
  [['CPU', '#4aa3df', '%', 100], ['Memory', '#8c79d8', ' GB', 16], ['Network', '#4bb08a', ' MB/s', 9]].forEach(([title, colour, unit, most], i) => {
    const top = 84 + i * 250;
    plate(x, 22, top, w - 44, 226, '#1d2026', 10);
    say(x, title, 44, top + 32, '#aeb3bd', '24px Segoe UI, Arial');
    say(x, (load(q, i) * most).toFixed(most > 20 ? 0 : 1) + unit, 178, top + 32, '#ffffff', '600 27px Segoe UI, Arial');
    x.strokeStyle = '#2c3038';
    x.lineWidth = 2;
    for (let k = 0; k < 4; k++) (x.beginPath(), x.moveTo(44, top + 66 + k * 44), x.lineTo(w - 44, top + 66 + k * 44), x.stroke());
    const line = new Path2D();
    for (let k = 0; k <= 160; k++) line.lineTo(44 + (k / 160) * (w - 88), top + 204 - load(q + k / 160 - 1, i) * 142);
    const area = new Path2D(line);
    area.lineTo(w - 44, top + 204);
    area.lineTo(44, top + 204);
    x.fillStyle = `${colour}30`;
    x.fill(area);
    x.strokeStyle = colour;
    x.lineWidth = 4;
    x.stroke(line);
  });
  const names = ['node', 'chrome', 'code', 'postgres', 'docker', 'python', 'redis', 'git'];
  say(x, 'Process', 34, 868, '#7f848e', '22px Segoe UI, Arial');
  say(x, 'CPU', w - 260, 868, '#7f848e');
  say(x, 'Mem', w - 120, 868, '#7f848e');
  names.forEach((one, i) => {
    const top = 910 + i * 45;
    if (i % 2 === 0) plate(x, 22, top - 22, w - 44, 45, '#1b1e23');
    say(x, one, 34, top, '#cfd3da', '25px Consolas, monospace');
    say(x, (load(q, i * 1.7) * (30 - i * 3.4)).toFixed(1), w - 260, top, i ? '#cfd3da' : '#e3b04b');
    say(x, String(Math.round(620 / (i + 1) + load(q, i) * 12)), w - 120, top, '#cfd3da');
  });
  say(x, 'All services are running', 34, h - 28, '#5fc27e', '22px Segoe UI, Arial');
};
const LOG = [['GET', '/', 200, 12], ['GET', '/film/room.film', 206, 31], ['GET', '/api/projects', 200, 24], ['POST', '/api/contact', 201, 48], ['GET', '/blog', 200, 17], ['GET', '/icon.png', 304, 2], ['GET', '/api/posts', 200, 22], ['GET', '/robots/room.webp', 200, 6], ['GET', '/api/health', 200, 3], ['POST', '/api/chat', 200, 86], ['GET', '/about', 200, 14], ['GET', '/api/projects', 304, 4]];
/** A server that answers: a new line twelve times a round. */
const serverAt = (x, w, h, q) => {
  plate(x, 0, 0, w, h, '#16181c');
  x.textBaseline = 'middle';
  plate(x, 0, 0, w, 50, '#25272d');
  ['#e0605a', '#d9a741', '#57a85a'].forEach((c, i) => plate(x, 18 + i * 28, 17, 16, 16, c, 8));
  say(x, 'npm run dev', w / 2 - 70, 26, '#a5a8b0', '24px Segoe UI, Arial');
  x.font = '25px Consolas, monospace';
  say(x, 'Ready on', 28, 84, '#5fc27e');
  say(x, 'http://localhost:3000', 152, 84, '#6fb7e8');
  const at = q * LOG.length;
  const first = Math.floor(at);
  const slide = smooth(clamp((at - first) * 3));
  x.save();
  x.beginPath();
  x.rect(0, 108, w, h - 118);
  x.clip();
  for (let i = 0; i < 14; i++) {
    const [way, path, status, time] = LOG[(first + i) % LOG.length];
    const top = 128 + (i - slide) * 34;
    x.globalAlpha = i === 13 ? slide : 1;
    say(x, way.padEnd(5), 28, top, way === 'GET' ? '#6fb7e8' : '#c69be0');
    say(x, path, 108, top, '#d5d8de');
    say(x, String(status), 530, top, status < 300 ? '#5fc27e' : '#d9a741');
    say(x, `${time} ms`, 610, top, '#7f848e');
    plate(x, 720, top - 5, time * 1.7 + 4, 9, '#33557a', 4);
  }
  x.globalAlpha = 1;
  x.restore();
};
const display3 = [[2048, 1168, ideAt], [780, 1338, graphsAt], [960, 608, serverAt]].map(([w, h, draw]) => {
  const map = paint(w, h, (x) => draw(x, w, h, 0));
  let shown = 0;
  const show = (q) => {
    if (q === shown) return;
    shown = q;
    draw(map.image.getContext('2d'), w, h, q);
    map.needsUpdate = true;
  };
  return { map, show };
});
const portrait = paint(2480, 1412, (x, w, h) => {
  // A little light behind him, so that dark hair and a dark hoodie stand out
  const light = x.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.46);
  light.addColorStop(0, '#38abff');
  light.addColorStop(1, '#028bef');
  x.fillStyle = light;
  x.fillRect(0, 0, w, h);
  x.imageSmoothingQuality = 'high';
  // Below the menu of the page, with the logo on his chest in the picture
  const k = h * 0.865;
  x.drawImage(face, w / 2 - k * 0.512, h * 0.142, k, k);
});
const sign = (text, ground, w, h, size, ink = '#0b0d12') =>
  paint(w, h, (x) => {
    x.fillStyle = ground;
    x.fillRect(0, 0, w, h);
    x.fillStyle = ink;
    x.font = `900 ${size}px Arial Black, Arial`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, w / 2, h * 0.53);
  });

/* ---------- Materials ---------- */
const wood = mat('#b98350', { kind: 'wood', fine: 0.42, bumpy: 0.5, contrast: 0.65, roughness: 0.42 });
const woodDeep = mat('#b98350', { kind: 'wood', fine: 0.42, bumpy: 0.5, contrast: 0.65, roughness: 0.42, grain: 'z' });
const woodUp = mat('#b98350', { kind: 'wood', fine: 0.42, bumpy: 0.5, contrast: 0.65, roughness: 0.42, grain: 'y' });
const white = mat('#eceae5', { roughness: 0.42 });
const black = mat('#16181d', { roughness: 0.42 });
const blue = mat('#0a6fc2', { roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.25 });
const cloth = mat('#1767a8', { kind: 'cloth', fine: 1.6, bumpy: 0.8, roughness: 0.95, fuzz: 0.6 });
const pale = mat('#dfe4e6', { kind: 'cloth', fine: 1.6, bumpy: 0.8, roughness: 0.95, fuzz: 0.5 });
const yellow = mat('#e2a01f', { roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.2 });
const red = mat('#c8432f', { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
const green = mat('#2f9d72', { roughness: 0.5 });
const steel = mat('#c3c8ce', { kind: 'metal', fine: 0.8, bumpy: 0.5, metalness: 0.95, roughness: 0.38 });
const leather = mat('#0d5fa8', { kind: 'leather', fine: 0.9, bumpy: 0.7, roughness: 0.5 });
const sofaCloth = mat('#34556f', { kind: 'cloth', fine: 1.25, bumpy: 1.1, contrast: 0.9, roughness: 0.96, fuzz: 0.6 });
const pages2 = mat('#ece4d2', { kind: 'paper', fine: 1.4, bumpy: 0.8, roughness: 0.95 });
const leaf = [mat('#2c6b35', { kind: 'leaf', fine: 0.9, bumpy: 0.6, roughness: 0.42, side: THREE.DoubleSide }), mat('#4c8f45', { kind: 'leaf', fine: 0.9, bumpy: 0.6, roughness: 0.42, side: THREE.DoubleSide })];
/** A cushion: full in the middle, thin at the seams, with a few soft dents. */
const cushionOf = (w, h, d, m, x, y, z, parent, full = 0.5) => {
  const g = new THREE.SphereGeometry(1, 72, 48);
  const p = g.attributes.position;
  const [a, b] = [rnd() * 9, rnd() * 9];
  const sized = [w, h, d];
  const thin = sized.indexOf(Math.min(w, h, d));
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    // A ball pressed into a box, thick or thin by how far it is from the seam
    const o = v.map((c, k) => Math.sign(c) * Math.abs(c) ** (k === thin ? 0.9 : 0.42));
    const [s, t] = [0, 1, 2].filter((k) => k !== thin).map((k) => o[k]);
    const middle = Math.max(0, (1 - s ** 4) * (1 - t ** 4));
    const dent = (cloudy(s * 0.13 + a, t * 0.13 + b, 9, 9, 3, 3) - 0.5) * 0.3 * middle;
    o[thin] = o[thin] * (1 - full + full * middle ** 0.6) + dent * Math.sign(o[thin]);
    p.setXYZ(i, (o[0] * w) / 2, (o[1] * h) / 2, (o[2] * d) / 2);
  }
  g.computeVertexNormals();
  const o = put(g, m, x, y, z, parent);
  o.userData.simple = new THREE.SphereGeometry(0.62, 10, 7).scale(w, h, d);
  return o;
};
/** A leaf that grows up along y and bends over. */
const leafOf = (long, broad, bend = 0.25) => {
  const g = new THREE.PlaneGeometry(1, 1, 10, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) * 2, p.getY(i) + 0.5];
    const half = Math.sin(Math.PI * v ** 0.75) ** 0.8 * (1 - v * 0.25);
    const wavy = Math.sin(v * 17 + u * 2) * 0.012 * Math.abs(u);
    p.setXYZ(i, (Math.abs(u) ** 1.4 * 0.32 * half * broad) / 2 - bend * long * v * v + wavy, long * v * (1 - bend * v * 0.35), (u * half * broad) / 2);
  }
  g.computeVertexNormals();
  return g;
};
const iron = mat('#1b1d20', { kind: 'metal', fine: 0.6, bumpy: 0.3, metalness: 0.6, roughness: 0.5 });
const plastic = mat('#1a1b1e', { roughness: 0.55 });
const rubber = mat('#121314', { roughness: 0.9 });
const alu = mat('#74787d', { kind: 'metal', fine: 0.8, bumpy: 0.35, metalness: 0.95, roughness: 0.42 });
const brass = mat('#b08a4a', { kind: 'metal', fine: 0.8, bumpy: 0.3, metalness: 0.95, roughness: 0.34 });
const ceramic = mat('#e9e4da', { roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.12 });
const V2 = (list) => list.map(([x, y]) => new THREE.Vector2(x, y));
/** Turned on a lathe: a profile of [radius, height]. */
const turned = (list, m, x, y, z, parent = scene, steps = 72) => put(new THREE.LatheGeometry(V2(list), steps), m, x, y, z, parent);
/** A bent rod or cable through some points. */
const rod = (points, radius, m, parent = scene, steps = 48) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), steps, radius, 10), m, 0, 0, 0, parent);
/** A picture on paper or cloth: it takes the light of the room, a screen does not. */
const printed = (map, w, h, x, y, z, parent, more = {}) => put(new THREE.PlaneGeometry(w, h), mat('#ffffff', { map, kind: 'plaster', fine: 1.5, bumpy: 0.15, contrast: 0.2, roughness: 0.85, ...more }), x, y, z, parent);
/** Moves every point of a geometry. */
const shaped = (g, change) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...change(p.getX(i), p.getY(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
};
const shining = [];
/** Shines by itself. `night`: how much of it is left in the dark, a number or [red, green, blue]. */
const shine = (color, night = 1) => {
  const m = new THREE.MeshBasicMaterial({ color });
  shining.push([m, m.color.clone(), Array.isArray(night) ? new THREE.Color(...night) : new THREE.Color().setScalar(night)]);
  return m;
};
const glowing = [];
/** A normal surface by day that gives light of its own at night. */
const lantern = (color, light, power, extra) => {
  const m = mat(color, extra);
  glowing.push([m, new THREE.Color(light).multiplyScalar(power)]);
  return m;
};
const signs3d = [lantern('#e4e2dd', '#3aa6ff', 0.2, { roughness: 0.35 }), lantern('#c2913d', '#ffa51f', 0.4, { kind: 'metal', fine: 0.8, bumpy: 0.3, metalness: 0.75, roughness: 0.36 })];
const dimmed = (o) => {
  shining.push([o.material, o.material.color.clone(), new THREE.Color(0.34, 0.36, 0.44)]);
  return o;
};
const letter3d = (text, size, material, parent, x, y, z, deep = 0.15) => {
  const g = new TextGeometry(text, { font, size, depth: size * deep, curveSegments: 12, bevelEnabled: true, bevelThickness: size * 0.025, bevelSize: size * 0.018, bevelSegments: 3 });
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(size * deep) / 2);
  return put(g, material, x, y, z, parent);
};
const puff = paint(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(0.5, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
});
/** Soft white cloud that always faces the camera. */
const cloud = (parent, size) => {
  const o = put(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 }), 0, 0, 0, parent);
  o.userData.noShadow = true;
  o.visible = false;
  return o;
};

/* ---------- Walls and floor ---------- */
box(9.05, 0.35, 8.05, mat('#cfc8bb', { kind: 'plaster', fine: 0.3, roughness: 0.9 }), 0, -0.18, 0, 0.012);
const planks = ['#94683f', '#a07247', '#875d38', '#9a6c44'].map((c) => mat(c, { kind: 'wood', fine: 0.34, bumpy: 0.45, grain: 'z', roughness: 0.4, polish: 2.6, contrast: 0.75 }));
for (let i = 0; i < 27; i++) {
  // Three boards to a row, cut at another place every time
  const cuts = [-3.95, -3.95 + 1.5 + ((i * 1.93) % 1.7), -3.95 + 4.4 + ((i * 2.71) % 1.9), 3.95];
  for (let k = 0; k < 3; k++) box(0.327, 0.05, cuts[k + 1] - cuts[k] - 0.006, planks[(i * 5 + k * 3 + (i >> 1)) % 4], -4.33 + i * 0.3333, 0.015, (cuts[k] + cuts[k + 1]) / 2, 0.005).userData.floor = true;
}
const wallPaint = (c) => mat(c, { kind: 'plaster', fine: 0.42, bumpy: 0.6, contrast: 0.8, roughness: 0.94 });
box(9, 6, 0.3, wallPaint('#57788f'), 0, 2.85, -4, 0.012);
box(0.3, 6, 8, wallPaint('#5c7e96'), -4.5, 2.85, 0, 0.012);
// Painted wood on the lower half: rails, stiles and a bevelled field in between
const trim = mat('#d9d6cf', { kind: 'wood', fine: 0.5, bumpy: 0.12, contrast: 0.08, roughness: 0.46 });
const wainscot = (parent, long, n) => {
  box(long, 1.62, 0.03, trim, 0, 0.83, 0.015, 0.004, parent);
  box(long, 0.3, 0.06, trim, 0, 0.19, 0.04, 0.01, parent);
  box(long, 0.05, 0.075, trim, 0, 0.345, 0.035, 0.012, parent).userData.noShadow = true;
  box(long, 0.05, 0.11, trim, 0, 1.655, 0.05, 0.015, parent);
  box(long, 0.05, 0.07, trim, 0, 1.614, 0.035, 0.01, parent).userData.noShadow = true;
  const step = long / n;
  for (let i = 0; i < n; i++) {
    // A raised field in a rounded frame, cut from one board
    const g = shaped(new THREE.PlaneGeometry(step, 1.2, 110, 110), (x, y) => {
      const d = Math.min(step / 2 - Math.abs(x), 0.6 - Math.abs(y));
      return [x, y, 0.011 * Math.exp(-(((d - 0.095) / 0.017) ** 2)) + 0.009 * smooth((d - 0.14) / 0.07)];
    });
    const o = put(g, trim, -long / 2 + (i + 0.5) * step, 0.98, 0.0304, parent);
    o.userData = { noShadow: true, simple: false };
  }
};
wainscot(group(scene, 0.15, 0, -3.85), 8.6, 9);
const sidePanels = group(scene, -4.35, 0, 0.05);
sidePanels.rotation.y = Math.PI / 2;
wainscot(sidePanels, 7.75, 8);
// A socket with a cable
const socket = group(sidePanels, 2.35, 0.62, 0.045);
box(0.17, 0.17, 0.02, ceramic, 0, 0, 0, 0.012, socket);
for (const x of [-0.025, 0.025]) cylinder(0.009, 0.009, 0.01, rubber, x, 0, 0.009, socket).rotation.x = Math.PI / 2;
// The rug: wool, with two woven bands
[[2.15, '#26415c', 0.03], [2.03, '#c9c0ae', 0.036], [1.72, '#26415c', 0.039], [1.64, '#c9c0ae', 0.042]].forEach(([r, c, h]) =>
  put(new THREE.CylinderGeometry(r, r + 0.012, h, 160), mat(c, { kind: 'rug', fine: 0.42, bumpy: 1.5, roughness: 1, fuzz: 1, contrast: 1.7 }), 0.6, 0.04 + h / 2, 0.6)
);

/* ---------- Desk ---------- */
box(5, 0.1, 1.9, wood, 0.4, 1.78, -2.6, 0.014);
// Steel frame
for (const x of [-1.95]) {
  for (const z of [-3.38, -1.82]) box(0.09, 1.69, 0.09, iron, x, 0.885, z, 0.008);
  box(0.09, 0.07, 1.6, iron, x, 1.69, -2.6, 0.008);
  box(0.09, 0.07, 1.6, iron, x, 0.09, -2.6, 0.008);
}
box(4.4, 0.08, 0.05, iron, 0.2, 1.68, -3.35, 0.008);
// Drawers: a carcass, fronts with a gap around them, pulls of bent steel
const lacquer = mat('#d8d6d0', { roughness: 0.4 });
box(1.15, 1.6, 1.6, lacquer, 2.15, 0.93, -2.62, 0.012);
box(1.06, 0.07, 1.5, rubber, 2.15, 0.09, -2.62, 0.01);
for (let i = 0; i < 3; i++) {
  const [y, h] = [[0.5, 0.66], [1.07, 0.44], [1.5, 0.36]][i];
  box(1.11, h, 0.045, lacquer, 2.15, y, -1.8, 0.008);
  rod([[1.95, y + h / 2 - 0.09, -1.775], [1.95, y + h / 2 - 0.09, -1.735], [1.97, y + h / 2 - 0.09, -1.725], [2.33, y + h / 2 - 0.09, -1.725], [2.35, y + h / 2 - 0.09, -1.735], [2.35, y + h / 2 - 0.09, -1.775]], 0.011, iron);
}
// The mat, with a stitched edge
box(3.1, 0.014, 0.86, mat('#23262b', { kind: 'cloth', fine: 1.8, bumpy: 0.5, roughness: 0.95 }), 0.35, 1.837, -2.03, 0.006);
rod([[-1.19, 1.845, -2.45], [1.89, 1.845, -2.45]], 0.005, plastic);
rod([[-1.19, 1.845, -1.61], [1.89, 1.845, -1.61]], 0.005, plastic);
// Cables behind the desk
rod([[0.25, 2.0, -3.2], [0.3, 1.72, -3.62], [0.1, 0.9, -3.68], [-0.7, 0.35, -3.6], [-1.1, 0.4, -3.4]], 0.018, rubber);
rod([[-1.6, 1.95, -3.0], [-1.55, 1.7, -3.62], [-1.4, 0.8, -3.66], [-1.2, 0.3, -3.45]], 0.014, rubber);

// The main screen shows code until the portrait slides over it
const [SW, SH] = [2.72, 1.55];
const [SX, SY, SZ] = [0.25, 3.0, -2.98];
const monitor = thing('monitor', SX, SY, SZ);
box(2.82, 1.66, 0.05, plastic, 0, -0.005, -0.03, 0.022, monitor);
box(2.5, 1.3, 0.1, plastic, 0, 0, -0.1, 0.045, monitor);
box(0.05, 0.006, 0.004, shine('#bfe3ff', 1), 1.28, -0.805, -0.004, 0.001, monitor).userData.noShadow = true;
const screen = new THREE.ShaderMaterial({
  uniforms: { code: { value: display3[0].map }, face: { value: portrait }, slide: { value: 0 }, off: { value: 0 }, dark: { value: 1 } },
  vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D code; uniform sampler2D face; uniform float slide; uniform float off; uniform float dark;
    void main() {
      vec3 c = texture2D(code, v).rgb * dark + vec3(.004, .005, .006) + vec3(.012, .014, .017) * smoothstep(.55, 1.25, v.x * .6 + v.y);
      if (slide > 0. && v.y < slide) c = texture2D(face, vec2(v.x, v.y + 1. - slide)).rgb;
      if (slide > 0. && slide < 1.) c = mix(c, vec3(1.), smoothstep(.012, .004, abs(v.y - slide)));
      gl_FragColor = vec4(mix(c, vec3(.0009, .0015, .0033), off), 1.);
    }`,
});
const display = put(new THREE.PlaneGeometry(SW, SH), screen, 0, 0, 0, monitor);
display.userData.noShadow = true;
box(0.2, 0.95, 0.045, alu, 0, -0.72, -0.2, 0.02, monitor);
cylinder(0.09, 0.09, 0.1, plastic, 0, -0.35, -0.16, monitor).rotation.x = Math.PI / 2;
box(0.95, 0.025, 0.6, alu, 0, -1.158, -0.06, 0.012, monitor);
// Six little screens that come out of it, each with another kind of work on it
const UI = 'Segoe UI, Arial';
const page = (title, ground, ink, accent, kind) =>
  paint(1080, 690, (x, w, h) => {
    const soft = `${ink}14`;
    const dim = `${ink}99`;
    plate(x, 0, 0, w, h, ground);
    x.textBaseline = 'middle';
    // The bar of a browser
    plate(x, 0, 0, w, 54, soft);
    ['#e0605a', '#d9a741', '#57a85a'].forEach((c, i) => plate(x, 22 + i * 28, 19, 16, 16, c, 8));
    plate(x, 130, 12, w - 260, 30, soft, 15);
    say(x, title, 44, 104, ink, `700 36px ${UI}`);
    plate(x, w - 200, 84, 156, 42, accent, 8);
    const card = (a, b, c, d) => {
      x.shadowColor = 'rgba(0,0,0,.18)';
      x.shadowBlur = 16;
      x.shadowOffsetY = 4;
      plate(x, a, b, c, d, ground, 10);
      x.shadowColor = 'transparent';
      plate(x, a, b, c, d, soft, 10);
    };
    const words = (a, b, c, k = 1) => plate(x, a, b, c, 9, k ? `${ink}55` : dim, 5);
    if (kind === 0)
      for (let i = 0; i < 6; i++) {
        const [a, b] = [44 + (i % 3) * 338, 156 + Math.floor(i / 3) * 262];
        card(a, b, 316, 240);
        const g = x.createLinearGradient(a, b, a + 316, b + 150);
        g.addColorStop(0, ['#8a6d52', '#50687c', '#6d7a5a', '#7a5563', '#4f5b6b', '#94836a'][i]);
        g.addColorStop(1, ['#c9ab86', '#93abc0', '#a9b692', '#b98c9b', '#8d9bac', '#d0c1a5'][i]);
        x.fillStyle = g;
        x.beginPath();
        x.roundRect(a, b, 316, 150, [10, 10, 0, 0]);
        x.fill();
        words(a + 18, b + 172, 170, 0);
        words(a + 18, b + 196, 110);
        say(x, ['24.00', '58.00', '16.50', '42.00', '99.00', '31.00'][i], a + 226, b + 186, ink, `600 26px ${UI}`);
      }
    if (kind === 1)
      ['To do', 'Doing', 'Done'].forEach((name, i) => {
        say(x, name, 48 + i * 338, 172, dim, `600 24px ${UI}`);
        for (let k = 0; k < 4 - (i % 2); k++) {
          card(44 + i * 338, 200 + k * 116, 316, 100);
          plate(x, 60 + i * 338, 216 + k * 116, 56, 8, ['#c77b4a', accent, '#5a9a78'][(i + k) % 3], 4);
          words(60 + i * 338, 240 + k * 116, 220 - ((k * 47) % 90), 0);
          words(60 + i * 338, 264 + k * 116, 140);
        }
      });
    if (kind === 2) {
      ['Visits', 'Signups', 'Sales'].forEach((name, i) => {
        card(44 + i * 338, 156, 316, 118);
        say(x, name, 64 + i * 338, 188, dim, `22px ${UI}`);
        say(x, ['48,210', '1,932', '12.4k'][i], 64 + i * 338, 234, ink, `600 38px ${UI}`);
      });
      card(44, 298, w - 88, 350);
      for (let i = 0; i < 24; i++) {
        const tall = 90 + 150 * (0.5 + 0.5 * Math.sin(i * 0.55)) * (0.55 + i / 50);
        plate(x, 76 + i * 39, 622 - tall, 23, tall, i === 19 ? accent : `${accent}66`, 4);
      }
    }
    if (kind === 3) {
      const g = x.createLinearGradient(44, 156, 460, 640);
      g.addColorStop(0, '#2f4a56');
      g.addColorStop(1, '#a88f6d');
      x.fillStyle = g;
      x.beginPath();
      x.roundRect(44, 156, 420, 490, 10);
      x.fill();
      say(x, 'Small tools, well made', 500, 190, ink, '700 44px Georgia');
      for (let i = 0; i < 14; i++) words(500, 246 + i * 28 + Math.floor(i / 5) * 14, i % 5 === 4 ? 260 : 530 - ((i * 37) % 60));
    }
    if (kind === 4) {
      const dots = [[180, 230], [420, 190], [760, 260], [930, 420], [300, 440], [560, 400], [760, 580], [430, 610], [130, 590]];
      x.strokeStyle = `${ink}40`;
      x.lineWidth = 2.5;
      for (const a of dots) for (const b of dots) if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 330) (x.beginPath(), x.moveTo(...a), x.lineTo(...b), x.stroke());
      dots.forEach(([a, b], i) => {
        plate(x, a - 24, b - 24, 48, 48, i % 3 ? '#54687a' : accent, 24);
        plate(x, a - 9, b - 9, 18, 18, ground, 9);
      });
    }
    if (kind === 5)
      ['How do I start?', 'Tell me what you want to build.', 'A room that reacts to a click.', 'Good. Here is a first plan.'].forEach((text, i) => {
        x.font = `27px ${UI}`;
        const long = x.measureText(text).width + 56;
        const a = i % 2 ? 44 : w - 44 - long;
        plate(x, a, 166 + i * 116, long, 76, i % 2 ? `${ink}1c` : accent, 20);
        say(x, text, a + 28, 205 + i * 116, i % 2 ? ink : '#ffffff');
      });
  });
const PAGES = [['Shop', '#f6f4f0', '#22262b', '#2f5f7d'], ['Board', '#eceff2', '#1d2329', '#2c6fa8'], ['Reports', '#ffffff', '#1c2127', '#2c6fa8'], ['Journal', '#f7f3ea', '#26221d', '#7a5a3a'], ['Network', '#191c21', '#e3e7ec', '#4aa3df'], ['Assistant', '#15181d', '#e6eaef', '#2c6fa8']];
const pages = PAGES.map((p, i) => {
  const g = group(monitor, 0, 0, 0);
  box(0.862, 0.557, 0.014, plastic, 0, 0, 0, 0.006, g);
  lit(page(...p, i), 0.846, 0.541, 0, 0, 0.0078, g);
  g.visible = false;
  return g;
});

const second = new THREE.Group();
second.position.set(-1.62, 2.72, -2.8);
second.rotation.y = 0.5;
second.userData.thing = 'monitor';
scene.add(second);
box(1.01, 1.69, 0.045, plastic, 0, 0.18, 0.02, 0.02, second);
box(0.8, 1.4, 0.08, plastic, 0, 0.18, -0.04, 0.035, second);
lit(display3[1].map, 0.95, 1.63, 0, 0.18, 0.0445, second);
box(0.12, 0.9, 0.04, alu, 0, -0.44, -0.1, 0.018, second);
box(0.56, 0.02, 0.42, alu, 0, -0.878, -0.02, 0.01, second);
['#e9d27a', '#d99bb0', '#9cc9b0'].forEach((c, i) => {
  // Sticky notes: held at the top, curling up below
  const note = put(shaped(new THREE.PlaneGeometry(0.16, 0.16, 8, 12), (x, y) => [x, y, 0.045 * Math.max(0, 0.3 - (y + 0.08) / 0.16) ** 1.6 + 0.003]), mat(c, { roughness: 0.95, side: THREE.DoubleSide, map: paint(128, 128, (p) => { p.fillStyle = '#fff'; p.fillRect(0, 0, 128, 128); p.strokeStyle = 'rgba(30,40,70,.75)'; p.lineWidth = 3; for (let k = 0; k < 3; k++) { p.beginPath(); for (let u = 16; u < 100 - k * 18; u += 4) p.lineTo(u, 40 + k * 24 + Math.sin(u * 0.55 + k * i) * 5); p.stroke(); } }) }), 0.36, 0.9 - i * 0.2, 0.046, second);
  note.rotation.z = [0.07, -0.08, 0.04][i];
});

/* ---------- Keyboard and mouse ---------- */
const keyboard = thing('keyboard', 0.2, 1.865, -2.05);
box(1.76, 0.05, 0.6, mat('#33363b', { kind: 'metal', fine: 0.8, bumpy: 0.25, metalness: 0.75, roughness: 0.45 }), 0, 0, 0, 0.014, keyboard);
box(1.69, 0.01, 0.53, rubber, 0, 0.022, 0, 0.003, keyboard);
const LEGENDS = ['esc', ...'1234567890-=', 'del', 'tab', ...'QWERTYUIOP[]', '\\', 'caps', ...'ASDFGHJKL;', "'", '#', 'enter', 'shift', 'Z', 'X', 'C', '', '', '', '', '', '', 'fn', '\u2190', '\u2193', '\u2192'];
const CAPS = [['#b7b2a6', '#26282c'], ['#1c5488', '#eef4fa'], ['#4a4d53', '#eceae5']];
const capMade = CAPS.map(([c]) => mat(c, { kind: 'plaster', fine: 3, bumpy: 0.2, contrast: 0.1, roughness: 0.62 }));
const legendMade = CAPS.map(([c, ink]) =>
  mat('#ffffff', {
    roughness: 0.62,
    contrast: 0.1,
    map: paint(1792, 512, (x) => {
      x.fillStyle = c;
      x.fillRect(0, 0, 1792, 512);
      x.fillStyle = ink;
      x.textBaseline = 'middle';
      LEGENDS.forEach((t, i) => {
        x.font = `600 ${t.length > 1 ? 34 : 58}px Arial`;
        x.fillText(t, (i % 14) * 128 + 26, Math.floor(i / 14) * 128 + (t.length > 1 ? 62 : 48));
      });
    }),
  })
);
/** A key cap: narrower at the top and a little hollow. */
const keycap = (w, d) =>
  shaped(new RoundedBoxGeometry(w, 0.07, d, 4, 0.012), (x, y, z) => {
    const up = clamp((y + 0.035) / 0.07);
    const slim = 1 - up * 0.022 / (w / 2);
    return [x * slim, y - (up > 0.95 ? 0.006 * (1 - clamp(Math.abs(x) / (w * 0.38)) ** 2) : 0), z * (1 - (up * 0.024) / (d / 2)) - up * 0.006];
  });
const keys = [];
for (let r = 0; r < 4; r++)
  for (let k = 0; k < 14; k++) {
    if (r === 3 && k > 3 && k < 10) continue;
    const edge = k === 0 || k === 13 || (r === 3 && (k < 1 || k > 9));
    const look = (r === 0 && k === 0) || (r === 2 && k === 13) ? 1 : edge ? 2 : 0;
    const o = put(keycap(0.107, 0.112), capMade[look], -0.77 + k * 0.118, 0.065, -0.19 + r * 0.125, keyboard);
    const face = new THREE.PlaneGeometry(0.058, 0.06);
    const uv = face.attributes.uv;
    for (let n = 0; n < 4; n++) uv.setXY(n, (k + uv.getX(n)) / 14, 1 - (r + 1 - uv.getY(n)) / 4);
    put(face, legendMade[look], 0, 0.0358, -0.006, o).rotation.x = -Math.PI / 2;
    keys.push([o, k, r]);
  }
keys.push([put(keycap(0.7, 0.112), capMade[0], 0.0, 0.065, 0.185, keyboard), 6.5, 3]);
rod([[-0.2, 1.88, -2.36], [-0.25, 1.86, -2.6], [0.05, 1.86, -2.9], [0.1, 1.85, -3.4]], 0.013, rubber);
const mouse = group(keyboard, 1.18, -0.02, 0.02);
const mouseShell = (g, m) => put(g, m, 0, 0, 0, mouse);
mouseShell(
  shaped(new THREE.SphereGeometry(1, 56, 36), (x, y, z) => {
    const waist = 1 - 0.13 * Math.exp(-((z - 0.05) ** 2) / 0.12);
    return [Math.sign(x) * Math.abs(x) ** 0.8 * 0.105 * waist, y < 0 ? y * 0.004 : y ** 0.85 * (0.085 + 0.02 * z), Math.sign(z) * Math.abs(z) ** 0.9 * 0.17];
  }),
  mat('#2a2c30', { kind: 'plaster', fine: 3, bumpy: 0.15, contrast: 0.1, roughness: 0.5 })
);
const wheel = cylinder(0.022, 0.022, 0.018, rubber, 0, 0.062, -0.095, mouse);
wheel.rotation.z = Math.PI / 2;

/* ---------- Mug ---------- */
const mug = thing('mug', -1.05, 1.842, -2.0);
const glaze = mat('#9c3527', { kind: 'smooth', fine: 1.2, bumpy: 0.8, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide });
turned([[0, 0.006], [0.1, 0.006], [0.104, 0], [0.114, 0], [0.122, 0.012], [0.131, 0.04], [0.135, 0.12], [0.136, 0.3], [0.138, 0.336], [0.1355, 0.342], [0.131, 0.336], [0.127, 0.3], [0.125, 0.1]], glaze, 0, 0, 0, mug, 96);
const ear = put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.125, 0.285, 0), V(-0.19, 0.287, 0), V(-0.232, 0.235, 0), V(-0.232, 0.15, 0), V(-0.19, 0.085, 0), V(-0.125, 0.07, 0)]), 60, 0.02, 16), glaze, 0, 0, 0, mug);
ear.scale.z = 1.35;
ear.userData.simple = false;
turned([[0, 0.292], [0.118, 0.292], [0.128, 0.295]], mat('#1d0e06', { roughness: 0.07, clearcoat: 1, side: THREE.DoubleSide }), 0, 0, 0, mug);
put(new THREE.TorusGeometry(0.122, 0.005, 8, 64), mat('#7a4a22', { roughness: 0.3 }), 0, 0.294, 0, mug).rotation.x = Math.PI / 2;
// The logo, fired into the glaze
const badge = paint(256, 256, (x) => {
  x.fillStyle = '#9c3527';
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#efe9dd';
  x.beginPath();
  x.moveTo(118, 40); x.lineTo(118, 96); x.lineTo(88, 128); x.lineTo(118, 160); x.lineTo(118, 216); x.lineTo(40, 128);
  x.fill();
  x.beginPath();
  x.moveTo(138, 40); x.lineTo(216, 128); x.lineTo(138, 216);
  x.fill();
});
put(new THREE.CylinderGeometry(0.1368, 0.1362, 0.15, 40, 1, true, -0.55, 1.1), mat('#ffffff', { map: badge, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }), 0, 0.185, 0, mug);
turned([[0, 0], [0.205, 0], [0.212, 0.006], [0.21, 0.016], [0, 0.016]], mat('#7d5633', { kind: 'wood', fine: 0.9, bumpy: 0.6, roughness: 0.6 }), -1.05, 1.832, -2.0);
// Steam: threads of mist that rise, twist and thin out. `rise` runs from 0 to 1 again and again
const steam = put(
  new THREE.PlaneGeometry(0.62, 1.15, 1, 1).translate(0, 0.575, 0),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { rise: { value: 0 }, strength: { value: 1 }, light: { value: 1 } },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float rise; uniform float strength; uniform float light;
      float dot2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float mist(vec2 p, float every) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3. - 2. * f);
        float a = mod(i.y, every); float b = mod(i.y + 1., every);
        return mix(mix(dot2(vec2(i.x, a)), dot2(vec2(i.x + 1., a)), f.x), mix(dot2(vec2(i.x, b)), dot2(vec2(i.x + 1., b)), f.x), f.y);
      }
      void main() {
        float y = v.y;
        float x = (v.x - .5) * 2.;
        // It sways more the higher it is
        x += (mist(vec2(3.5, y * 2. - rise * 2.), 2.) - .5) * 1.1 * y + (mist(vec2(9.5, y * 5. - rise * 5.), 5.) - .5) * .35 * y;
        float wide = mix(.26, .62, y);
        float k = 0.;
        for (int i = 0; i < 3; i++) {
          float n = float(i);
          float every = 3. + n;
          float m = mist(vec2(x * (2.2 + n * 1.5) + n * 7.3 + y * 1.3, y * every - rise * every), every);
          k += pow(1. - abs(2. * m - 1.), 5. - n) * (.62 - n * .13);
        }
        float a = k * exp(-pow(abs(x) / wide, 2.) * 1.6) * smoothstep(0., .1, y) * pow(1. - y, 1.5) * .8 * strength;
        gl_FragColor = vec4(vec3(.86, .9, .95) * light, clamp(a, 0., .75));
      }`,
  }),
  -1.05, 2.13, -2.0
);
steam.userData.noShadow = true;

/* ---------- On and around the desk ---------- */
const notebook = new THREE.Group();
notebook.position.set(-1.62, 1.835, -2.02);
notebook.rotation.y = 0.35;
scene.add(notebook);
const hide = mat('#5a3a22', { kind: 'leather', fine: 1.8, bumpy: 0.8, roughness: 0.6 });
box(0.43, 0.012, 0.58, hide, 0, 0.006, 0, 0.005, notebook);
box(0.4, 0.045, 0.55, pages2, 0.008, 0.034, 0, 0.004, notebook);
box(0.43, 0.012, 0.58, hide, 0, 0.062, 0, 0.005, notebook);
box(0.018, 0.066, 0.58, hide, -0.212, 0.034, 0, 0.007, notebook);
box(0.012, 0.07, 0.582, rubber, 0.16, 0.034, 0, 0.003, notebook);
const pen = group(notebook, 0.02, 0.084, 0);
pen.rotation.set(Math.PI / 2, 0, 0.5);
turned([[0, -0.22], [0.004, -0.215], [0.012, -0.17], [0.0145, -0.15], [0.0145, 0.02], [0.016, 0.022], [0.016, 0.2], [0.012, 0.215], [0, 0.216]], mat('#18324c', { roughness: 0.2, clearcoat: 1 }), 0, 0, 0, pen, 32);
box(0.006, 0.13, 0.006, brass, 0, 0.13, 0.02, 0.002, pen);
cylinder(0.0165, 0.0165, 0.012, brass, 0, 0.021, 0, pen);
// Phone: steel edge, glass on top
const phone = new THREE.Group();
phone.position.set(1.74, 1.845, -1.98);
phone.rotation.y = -0.2;
scene.add(phone);
box(0.2, 0.022, 0.42, alu, 0, 0, 0, 0.01, phone);
box(0.192, 0.006, 0.412, mat('#07080a', { roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }), 0, 0.01, 0, 0.003, phone);
// Headphones on their stand
const phones = new THREE.Group();
phones.position.set(2.08, 1.832, -2.35);
phones.rotation.y = -0.5;
scene.add(phones);
turned([[0, 0], [0.13, 0], [0.135, 0.008], [0.13, 0.018], [0.02, 0.022], [0.012, 0.04], [0.012, 0.56], [0, 0.56]], alu, 0, 0, 0, phones);
rod([[-0.09, 0.545, 0], [-0.04, 0.562, 0], [0.04, 0.562, 0], [0.09, 0.545, 0]], 0.016, alu, phones);
const softLeather = mat('#1c1c1e', { kind: 'leather', fine: 2.6, bumpy: 0.7, roughness: 0.6 });
rod([[-0.185, 0.3, 0], [-0.187, 0.42, 0], [-0.13, 0.535, 0], [0, 0.582, 0], [0.13, 0.535, 0], [0.187, 0.42, 0], [0.185, 0.3, 0]], 0.012, alu, phones, 70);
const bandPad = rod([[-0.14, 0.512, 0], [-0.07, 0.557, 0], [0, 0.568, 0], [0.07, 0.557, 0], [0.14, 0.512, 0]], 0.022, softLeather, phones);
bandPad.scale.z = 1.8;
for (const side of [-1, 1]) {
  const ear = group(phones, side * 0.175, 0.27, 0);
  ear.rotation.z = -side * (Math.PI / 2) + side * 0.06;
  turned([[0, 0.05], [0.055, 0.048], [0.085, 0.036], [0.098, 0.012], [0.098, 0], [0.09, -0.006]], mat('#2b2d31', { roughness: 0.4 }), 0, 0, 0, ear, 48);
  put(new THREE.TorusGeometry(0.066, 0.031, 18, 48), softLeather, 0, -0.026, 0, ear).rotation.x = Math.PI / 2;
  put(new THREE.TorusGeometry(0.07, 0.003, 8, 48), alu, 0, 0.044, 0, ear).rotation.x = Math.PI / 2;
}
// Waste paper basket of wire mesh, with real crumpled paper
const mesh = paint(512, 256, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  x.strokeStyle = '#fff';
  x.lineWidth = 3.4;
  for (let i = -h; i < w + h; i += 16) (x.beginPath(), x.moveTo(i, 0), x.lineTo(i + h, h), x.moveTo(i + h, 0), x.lineTo(i, h), x.stroke());
});
mesh.wrapS = THREE.RepeatWrapping;
mesh.repeat.set(3, 1);
put(new THREE.CylinderGeometry(0.3, 0.22, 0.6, 72, 1, true), new THREE.MeshBasicMaterial({ map: mesh, color: DARK ? '#0a0b0d' : '#26282b', alphaTest: 0.4, side: THREE.DoubleSide }), 3.45, 0.35, -2.3);
put(new THREE.TorusGeometry(0.3, 0.012, 10, 72), iron, 3.45, 0.65, -2.3).rotation.x = Math.PI / 2;
turned([[0, 0], [0.222, 0], [0.225, 0.03], [0.216, 0.032], [0.21, 0.01], [0, 0.01]], iron, 3.45, 0.045, -2.3);
const sheet = mat('#e2ddd2', { kind: 'plaster', fine: 1.4, bumpy: 0.5, contrast: 0.3, roughness: 0.95, flatShading: true });
const crumpled = (radius, n) =>
  shaped(new THREE.IcosahedronGeometry(radius, 7), (x, y, z) => {
    const fold = (a, b, c) => Math.abs((((x * a + y * b + z * c) / radius + n * 0.37 + 9) % 1) - 0.5);
    const k = 0.74 + fold(0.9, 0.5, -0.7) * 0.34 + fold(-0.6, 1.3, 0.8) * 0.26 + fold(1.7, -0.9, 1.4) * 0.16;
    return [x * k, y * k, z * k];
  });
for (let i = 0; i < 9; i++) put(crumpled(0.13, i), sheet, i < 7 ? 3.45 + Math.cos(i * 2.2) * 0.13 : 2.95 + (i - 7) * 0.33, i < 7 ? 0.4 + i * 0.045 : 0.135, i < 7 ? -2.3 + Math.sin(i * 2.2) * 0.12 : -1.3 - (i - 7) * 0.25).rotation.set(i, i * 2, 0);
// Rucksack
const bag = new THREE.Group();
bag.position.set(-2.75, 0.05, -3.2);
bag.rotation.y = 0.35;
scene.add(bag);
const canvas = mat('#6f5a38', { kind: 'cloth', fine: 1.7, bumpy: 1, roughness: 0.95, fuzz: 0.4 });
cushionOf(0.86, 1.12, 0.52, canvas, 0, 0.55, 0, bag, 0.35);
cushionOf(0.64, 0.5, 0.24, canvas, 0, 0.32, 0.25, bag, 0.35);
const flap = cushionOf(0.8, 0.4, 0.3, canvas, 0, 0.92, 0.12, bag, 0.35);
flap.rotation.x = -0.12;
for (const x of [-0.2, 0.2]) {
  box(0.055, 0.55, 0.012, hide, x, 0.72, 0.31, 0.004, bag);
  box(0.075, 0.05, 0.02, brass, x, 0.55, 0.32, 0.006, bag);
}
rod([[-0.1, 1.06, 0], [-0.08, 1.16, 0], [0.08, 1.16, 0], [0.1, 1.06, 0]], 0.02, hide, bag);
// Slippers of felt
const felt = mat('#6d7278', { kind: 'rug', fine: 1.6, bumpy: 0.5, roughness: 1, fuzz: 1, contrast: 0.7, side: THREE.DoubleSide });
for (const [x, turnBy] of [[-2.74, -0.22], [-2.42, -0.08]]) {
  const shoe = group(scene, x, 0.045, 1.85);
  shoe.rotation.y = turnBy;
  const sole = (h, m, y, k = 1) => put(shaped(new THREE.CylinderGeometry(1, 1, h, 64), (a, b, c) => [a * k * (0.1 + 0.012 * Math.sin(c * 2.2 + 0.6)), b, c * k * 0.25]), m, 0, y, 0, shoe);
  sole(0.03, rubber, 0.015);
  sole(0.02, felt, 0.04, 0.96);
  // Open at the heel
  put(shaped(new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2), (a, b, c) => [a * 0.102, b * (0.105 - 0.02 * c) * clamp(1.25 - c * 1.4), Math.min(c, 0.28) * 0.245]), felt, 0, 0.045, 0, shoe);
}
const ballMap = paint(1024, 512, (x, w, h) => {
  x.fillStyle = '#a4511f';
  x.fillRect(0, 0, w, h);
  x.strokeStyle = '#17100c';
  x.lineWidth = 7;
  const line = (f) => {
    x.beginPath();
    for (let i = 0; i <= 200; i++) x.lineTo(...f(i / 200));
    x.stroke();
  };
  line((k) => [k * w, h / 2]);
  for (const a of [0, 0.25, 0.5, 0.75, 1]) if (a % 0.5 === 0) line((k) => [a * w, k * h]);
  // The two curved seams
  for (const a of [0.25, 0.75]) for (const side of [-1, 1]) line((k) => [(a + side * 0.135 * Math.sin(k * Math.PI) ** 0.8) * w, (0.12 + k * 0.76) * h]);
});
put(new THREE.SphereGeometry(0.31, 72, 48), mat('#ffffff', { map: ballMap, kind: 'leather', fine: 3.4, bumpy: 1.5, roughness: 0.66 }), 2.35, 0.35, 2.75).rotation.set(0.5, 0.4, 0.3);

/* ---------- Computer case with fans ---------- */
const pc = thing('pc', -1.12, 0.05, -2.7, 0.12);
const steelBlack = mat('#17181b', { kind: 'plaster', fine: 2.4, bumpy: 0.3, contrast: 0.15, metalness: 0.4, roughness: 0.5 });
for (const x of [-0.24, 0.24]) for (const z of [-0.5, 0.5]) cylinder(0.035, 0.04, 0.04, rubber, x, 0.02, z, pc);
for (const y of [0.055, 1.285]) box(0.62, 0.03, 1.25, steelBlack, 0, y, 0, 0.008, pc);
box(0.02, 1.22, 1.25, steelBlack, -0.3, 0.67, 0, 0.006, pc);
box(0.62, 1.22, 0.02, steelBlack, 0, 0.67, -0.615, 0.006, pc);
for (const x of [-0.295, 0.295]) box(0.03, 1.22, 0.03, steelBlack, x, 0.67, 0.61, 0.006, pc);
// What is inside, behind glass on the right
box(0.02, 1.05, 1.0, mat('#101a22', { roughness: 0.6 }), -0.26, 0.7, -0.05, 0.004, pc);
box(0.34, 0.13, 0.8, mat('#24272c', { kind: 'metal', fine: 0.8, bumpy: 0.3, metalness: 0.7, roughness: 0.4 }), 0.02, 0.56, -0.16, 0.012, pc);
box(0.006, 0.02, 0.5, shine('#4fb9ff', 1.1), 0.192, 0.565, -0.16, 0.002, pc).userData.noShadow = true;
box(0.24, 0.26, 0.2, alu, -0.1, 0.9, -0.2, 0.01, pc);
for (let i = 0; i < 4; i++) {
  box(0.12, 0.3, 0.012, steelBlack, -0.18, 0.92, 0.06 + i * 0.045, 0.004, pc);
  box(0.125, 0.02, 0.014, shine(['#ff7a5c', '#4fb9ff', '#7de0a8', '#4fb9ff'][i], 1.1), -0.18, 1.075, 0.06 + i * 0.045, 0.004, pc).userData.noShadow = true;
}
box(0.6, 0.26, 1.2, steelBlack, 0, 0.2, 0, 0.006, pc);
rod([[0.0, 0.62, 0.1], [0.12, 0.72, 0.25], [0.02, 0.5, 0.38], [0.0, 0.33, 0.3]], 0.016, rubber, pc);
const smoked = new THREE.MeshPhysicalMaterial({ color: '#0b0f14', transparent: true, opacity: 0.38, roughness: 0.03, envMapIntensity: 1.6 });
put(new THREE.PlaneGeometry(1.2, 1.18), smoked, 0.311, 0.67, 0, pc).rotation.y = Math.PI / 2;
const fans = [1.05, 0.67, 0.29].map((y) => {
  box(0.36, 0.36, 0.05, plastic, 0, y, 0.585, 0.02, pc);
  put(new THREE.TorusGeometry(0.163, 0.012, 14, 72), plastic, 0, y, 0.622, pc);
  const ring = put(new THREE.TorusGeometry(0.15, 0.0065, 12, 72), new THREE.MeshBasicMaterial({ color: '#28b4ff' }), 0, y, 0.622, pc);
  ring.userData.noShadow = true;
  cylinder(0.145, 0.145, 0.01, rubber, 0, y, 0.607, pc).rotation.x = Math.PI / 2;
  const blades = group(pc, 0, y, 0.622);
  const milk = mat('#8d98a3', { roughness: 0.35, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    // Curved and twisted, as a fan has them
    const g = shaped(new THREE.PlaneGeometry(1, 1, 10, 8), (u, v) => {
      const out = 0.038 + (v + 0.5) * 0.1;
      const a = u * 0.82 + (v + 0.5) * 0.55;
      return [Math.cos(a) * out, Math.sin(a) * out, u * 0.028 * (1 - (v + 0.5) * 0.4)];
    });
    put(g, milk, 0, 0, 0, blades).rotation.z = (i / 7) * TAU;
  }
  turned([[0, 0.016], [0.034, 0.014], [0.04, 0.006], [0.04, -0.01]], plastic, 0, 0, 0, blades, 40).rotation.x = Math.PI / 2;
  return [ring, blades];
});

/* ---------- Chair ---------- */
const chair = thing('chair', 2.3, 0, -0.35, -0.75);
const seatHide = mat('#2b2420', { kind: 'leather', fine: 1.1, bumpy: 0.9, roughness: 0.5 });
box(0.98, 0.05, 0.94, plastic, 0, 1.0, 0, 0.02, chair);
/** A padded shell with stitched channels across. */
const padded = (w, h, d, rows) =>
  shaped(new RoundedBoxGeometry(w, h, d, 30, Math.min(w, h, d) * 0.48), (x, y, z) => {
    const v = h > d ? y / h + 0.5 : z / d + 0.5;
    const groove = Math.abs(Math.sin(v * Math.PI * rows)) ** 0.35;
    const side = 1 - clamp((Math.abs(x) - w * 0.36) / (w * 0.1));
    const k = 1 - (1 - groove) * 0.3 * side;
    return h > d ? [x, y, z * k + 0.22 * (x / w) ** 2 * -0.5] : [x, y * k + (x / w) ** 2 * 0.12, z];
  });
put(padded(1.12, 0.19, 1.08, 5), seatHide, 0, 1.12, 0, chair).userData.simple = new THREE.BoxGeometry(1.1, 0.18, 1.05);
const backRest = group(chair, 0, 1.92, 0.54);
backRest.rotation.x = 0.13;
put(padded(1.06, 1.36, 0.17, 7), seatHide, 0, 0, 0, backRest).userData.simple = new THREE.BoxGeometry(1.05, 1.35, 0.16);
put(padded(0.66, 0.3, 0.15, 2), seatHide, 0, 0.86, -0.02, backRest);
for (const x of [-0.2, 0.2]) cylinder(0.014, 0.014, 0.3, alu, x, 0.72, 0.02, backRest);
rod([[0, 0.98, 0.1], [0, 0.99, 0.52], [0, 1.1, 0.68], [0, 1.5, 0.67], [0, 1.95, 0.64]], 0.045, alu, chair);
for (const x of [-0.6, 0.6]) {
  rod([[x * 0.6, 1.0, 0.1], [x, 1.02, 0.1], [x * 1.05, 1.2, 0.08], [x * 1.05, 1.42, 0.05]], 0.028, alu, chair);
  put(padded(0.13, 0.06, 0.56, 1), seatHide, x * 1.05, 1.46, 0.0, chair);
}
const foot = new THREE.Group();
foot.position.copy(chair.position);
foot.rotation.y = -0.75;
foot.userData.thing = 'chair';
scene.add(foot);
cylinder(0.06, 0.06, 0.3, plastic, 0, 0.86, 0, foot);
cylinder(0.032, 0.032, 0.5, alu, 0, 0.6, 0, foot);
turned([[0, 0.44], [0.05, 0.44], [0.08, 0.38], [0.085, 0.28], [0, 0.28]], alu, 0, 0, 0, foot);
for (let i = 0; i < 5; i++) {
  const arm = group(foot, 0, 0, 0);
  arm.rotation.y = -i * 1.2566;
  put(shaped(new RoundedBoxGeometry(0.62, 0.07, 0.1, 4, 0.03), (x, y, z) => { const k = x / 0.62 + 0.5; return [x + 0.33, y * (1 - k * 0.4) + 0.34 - k * 0.13, z * (1 - k * 0.4)]; }), alu, 0, 0, 0, arm);
  for (const z of [-0.032, 0.032]) cylinder(0.062, 0.062, 0.036, rubber, 0.62, 0.105, z, arm).rotation.x = Math.PI / 2;
  box(0.09, 0.06, 0.1, plastic, 0.6, 0.155, 0, 0.025, arm);
}

/* ---------- Shelves and books ---------- */
// Title, author, colour, ink, look, height, thickness. The covers are our own
const LIBRARY = [
  ['Clean Code', 'R. Martin', '#23292f', '#e8e4da', 0, 0.72, 0.13],
  ['JavaScript', 'The Good Parts', '#c9a227', '#1c1a14', 1, 0.66, 0.1],
  ['Refactoring', 'M. Fowler', '#7d2a26', '#f0e4c8', 2, 0.74, 0.14],
  ['Algorithms', 'T. Cormen', '#e4dfd3', '#7d2a26', 3, 0.82, 0.2],
  ['Design Patterns', 'E. Gamma', '#2c4a66', '#e9eef2', 2, 0.74, 0.14],
  ['Deep Learning', 'I. Goodfellow', '#33302c', '#d9a441', 1, 0.8, 0.17],
  ['Python', 'Crash Course', '#355e52', '#efe9d6', 0, 0.7, 0.13],
  ['Linux', 'Command Line', '#dcd6c6', '#24303a', 1, 0.68, 0.12],
  ['Pragmatic', 'Programmer', '#1f3550', '#e6c56a', 3, 0.73, 0.13],
  ['React', 'Up & Running', '#e8e5dc', '#1d5f94', 0, 0.7, 0.11],
  ['Databases', 'Internals', '#5b2f3a', '#efdcc4', 3, 0.76, 0.16],
  ['Node.js', 'In Action', '#40573a', '#eee8d6', 1, 0.68, 0.12],
  ['Systems', 'Design', '#262a30', '#8fc3ea', 2, 0.77, 0.14],
  ['TypeScript', 'Handbook', '#1f5a8c', '#f2f2ee', 0, 0.71, 0.12],
  ['Networks', 'A. Tanenbaum', '#8a5a2b', '#f3e8d2', 3, 0.79, 0.16],
  ['Machine Learning', 'Hands-On', '#d8d0bd', '#8a3b22', 2, 0.75, 0.14],
];
const spineOf = ([title, author, ground, ink, look, h, thick]) =>
  paint(Math.round(thick * 1500), Math.round(h * 1500), (x, w, tall) => {
    x.fillStyle = ground;
    x.fillRect(0, 0, w, tall);
    x.fillStyle = ink;
    const band = (at, high) => x.fillRect(0, tall * at, w, tall * high);
    if (look === 0) (band(0.05, 0.006), band(0.93, 0.006));
    if (look === 1) (band(0, 0.13), band(0.965, 0.012));
    if (look === 2) (band(0.075, 0.005), band(0.09, 0.012), band(0.8, 0.005), band(0.93, 0.012));
    if (look === 3) for (const at of [0.06, 0.2, 0.78, 0.92]) (band(at, 0.004), band(at + 0.012, 0.004));
    x.save();
    x.translate(w / 2, tall * (look === 1 ? 0.17 : look === 3 ? 0.235 : 0.13));
    x.rotate(Math.PI / 2);
    x.textBaseline = 'middle';
    const face = ['Arial', 'Arial Black, Arial', 'Georgia', 'Georgia'][look];
    let size = w * 0.62;
    const room = tall * (look === 3 ? 0.52 : 0.55);
    do x.font = `${look === 2 ? 'italic ' : ''}700 ${(size *= 0.96)}px ${face}`;
    while (x.measureText(title).width > room);
    x.fillText(title, 0, w * 0.02);
    x.restore();
    x.save();
    x.translate(w / 2, tall * 0.905);
    x.rotate(Math.PI / 2);
    x.textBaseline = 'middle';
    x.textAlign = 'right';
    x.globalAlpha = 0.8;
    x.font = `500 ${Math.min(w * 0.26, 44)}px Arial`;
    if (look !== 3) x.fillText(author, 0, 0);
    x.restore();
    // Handled: paler at the ends and along the edges
    const worn = x.createLinearGradient(0, 0, w, 0);
    worn.addColorStop(0, 'rgba(255,245,225,.22)');
    worn.addColorStop(0.12, 'rgba(255,245,225,0)');
    worn.addColorStop(0.88, 'rgba(0,0,0,0)');
    worn.addColorStop(1, 'rgba(0,0,0,.25)');
    x.fillStyle = worn;
    x.fillRect(0, 0, w, tall);
  });
/** A hard cover with a rounded back, that sticks out a little around the pages. The back looks along x. */
const bookOf = (one, parent, deep = 0.5) => {
  const [, , ground, , look, h, thick] = one;
  const cover = mat(ground, { kind: look > 1 ? 'cloth' : 'smooth', fine: 3, bumpy: look > 1 ? 0.4 : 0.8, contrast: 0.4, roughness: look > 1 ? 0.8 : 0.38 });
  for (const side of [-1, 1]) box(deep, h, 0.011, cover, 0, h / 2, side * (thick / 2 - 0.0055), 0.003, parent);
  box(deep - 0.035, h - 0.03, thick - 0.02, pages2, -0.012, h / 2, 0, 0.002, parent);
  const back = shaped(new THREE.PlaneGeometry(thick, h, 14, 1), (x, y) => [x, y, 0.02 * (1 - (x / (thick / 2)) ** 2)]);
  const o = put(back, mat('#ffffff', { map: spineOf(one), kind: look > 1 ? 'cloth' : 'smooth', fine: 3, bumpy: look > 1 ? 0.35 : 0.7, contrast: 0.25, roughness: look > 1 ? 0.8 : 0.36, side: THREE.DoubleSide }), deep / 2, h / 2, 0, parent);
  o.rotation.y = Math.PI / 2;
  // The hollow between back and cover
  for (const side of [-1, 1]) box(0.012, h, 0.004, mat(ground, { roughness: 0.9 }), deep / 2 - 0.02, h / 2, side * (thick / 2 - 0.001), 0.001, parent);
};
const books = [];
let taken = 0;
for (const [y, n] of [[4.3, 9], [3.2, 7]]) {
  box(0.72, 0.06, 2.7, woodDeep, -3.98, y + 0.015, -1.6, 0.006);
  for (const z of [-2.7, -0.5]) {
    box(0.6, 0.014, 0.05, iron, -4.02, y - 0.022, z, 0.004);
    box(0.014, 0.34, 0.05, iron, -4.33, y - 0.18, z, 0.004);
    rod([[-4.32, y - 0.32, z], [-4.15, y - 0.22, z], [-3.8, y - 0.03, z]], 0.011, iron);
  }
  let z = -2.86;
  for (let i = 0; i < n; i++) {
    const one = LIBRARY[taken++];
    const thick = one[6];
    const b = thing('books', -3.95 + ((i * 7) % 5) * 0.012, y + 0.046, z + thick / 2);
    bookOf(one, b);
    // The last ones lean on the others
    if (i === n - 1 && n === 9) (b.rotation.x = -0.13, (b.position.z += 0.1));
    books.push(b);
    z += thick + 0.006;
  }
}
// The book that opens
const tome = thing('books', -3.95, 3.25, -1.34);
const TH = 0.78;
const bound = mat('#1f5a8c', { kind: 'cloth', fine: 3, bumpy: 0.4, roughness: 0.8 });
const tomeCover = paint(825, 1155, (x, w, h) => {
  x.fillStyle = '#1f5a8c';
  x.fillRect(0, 0, w, h);
  x.strokeStyle = x.fillStyle = '#e3c77e';
  x.lineWidth = 5;
  x.strokeRect(48, 48, w - 96, h - 96);
  x.lineWidth = 2;
  x.strokeRect(62, 62, w - 124, h - 124);
  x.textAlign = 'center';
  x.font = '700 118px Georgia';
  ['Build', 'It', 'Small'].forEach((word, i) => x.fillText(word, w / 2, 330 + i * 128));
  x.lineWidth = 7;
  for (const [a, b] of [[-1, -60], [1, 60]]) {
    x.beginPath();
    x.moveTo(w / 2 + b, 720);
    x.lineTo(w / 2 + b + a * 70, 790);
    x.lineTo(w / 2 + b, 860);
    x.stroke();
  }
  x.font = 'italic 40px Georgia';
  x.fillText('Notes on good software', w / 2, 985);
});
const half = [-1, 1].map((side) => {
  const g = group(tome, 0, TH / 2, 0);
  box(0.56, TH, 0.016, bound, side * 0.28, 0, -0.045, 0.005, g);
  put(new THREE.PlaneGeometry(0.55, TH - 0.01), mat('#ffffff', { map: tomeCover, kind: 'cloth', fine: 3, bumpy: 0.4, contrast: 0.3, roughness: 0.8 }), side * 0.28, 0, -0.0534, g).rotation.y = Math.PI;
  put(shaped(new RoundedBoxGeometry(0.52, TH * 0.95, 0.055, 12, 0.004), (x, y, z) => [x, y, z + (z > 0 ? 0.02 * Math.sin(clamp((side * x) / 0.52 + 0.5) * Math.PI) - 0.012 : 0)]), pages2, side * 0.268, 0, -0.008, g);
  return g;
});
const WORDS = 'the best way to learn how a system works is to build a small one yourself read the code change one thing and watch what happens write down why you chose it a good interface hides the hard part and shows the useful part measure before you make it faster and name things after what they do'.split(' ');
const print = paint(1024, 1440, (x, w, h) => {
  x.fillStyle = '#f1ebdc';
  x.fillRect(0, 0, w, h);
  const fold = x.createLinearGradient(0, 0, w, 0);
  fold.addColorStop(0, 'rgba(90,70,40,.35)');
  fold.addColorStop(0.12, 'rgba(90,70,40,0)');
  x.fillStyle = fold;
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#26221c';
  x.font = '700 62px Georgia';
  x.fillText('Build it small', 120, 190);
  x.font = '31px Georgia';
  let [left, top, n] = [120, 290, 0];
  while (top < h - 150) {
    const word = WORDS[n++ % WORDS.length];
    const long = x.measureText(`${word} `).width;
    if (left + long > w - 100) {
      left = 120;
      top += 46;
      if (n % 61 < 9) top += 34;
    }
    x.fillText(word, left, top);
    left += long;
  }
  x.font = '26px Georgia';
  x.fillText('42', w / 2, h - 70);
});
const curved = (g) => shaped(g, (x, y) => [x, y, 0.02 * Math.sin(clamp(Math.abs(x) / 0.49 + 0.0) * Math.PI)]);
half.forEach((g, i) => {
  const side = i ? 1 : -1;
  const leafPage = shaped(new THREE.PlaneGeometry(0.5, TH * 0.93, 16, 1), (x, y) => [x, y, 0.02 * Math.sin(clamp((side * x) / 0.52 + 0.5) * Math.PI)]);
  put(leafPage, mat('#ffffff', { map: print, kind: 'plaster', fine: 2, bumpy: 0.15, contrast: 0.2, roughness: 0.95 }), side * 0.262, 0, 0.0085, g);
});
const sheets = [0, 1, 2].map(() => {
  const g = group(tome, 0, TH / 2, 0.03);
  put(curved(new THREE.PlaneGeometry(0.49, TH * 0.9, 14, 1).translate(0.25, 0, 0)), mat('#ffffff', { map: print, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0, g);
  const back = curved(new THREE.PlaneGeometry(0.49, TH * 0.9, 14, 1).translate(0.25, 0, 0));
  const { uv } = back.attributes;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  put(back, mat('#ffffff', { map: print, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0, g);
  g.visible = false;
  return g;
});
// Thin paper lets light through, and the shadow of a page that turns would fall on the page itself a moment later
for (const g of sheets) g.traverse((o) => (o.userData.noShadow = true));
// A fern beside them, and a pile on the floor
const fern = thing('plant', -3.92, 3.245, -0.62);
turned([[0, 0], [0.095, 0], [0.13, 0.03], [0.15, 0.13], [0.14, 0.24], [0.128, 0.242], [0.13, 0.2], [0, 0.2]], mat('#c9c2b4', { kind: 'plaster', fine: 1.3, bumpy: 0.9, contrast: 0.6, roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, fern);
turned([[0, 0.205], [0.13, 0.2]], mat('#2a1c12', { kind: 'rug', fine: 1.4, roughness: 1, side: THREE.DoubleSide }), 0, 0, 0, fern);
const swaying = [];
for (let i = 0; i < 26; i++) {
  const g = group(fern, 0, 0.2, 0);
  g.rotation.y = i * 2.4;
  const inner = group(g, 0, 0, 0);
  put(leafOf(0.36 + ((i * 7) % 5) * 0.035, 0.09, 0.55 + (i % 3) * 0.3), leaf[i % 2], 0, 0, 0, inner);
  inner.rotation.z = -(0.2 + ((i * 3) % 7) * 0.1);
  swaying.push([inner, inner.rotation.z, i]);
}
for (let i = 0; i < 4; i++) {
  const b = group(scene, 3.5, 0.045 + [0, 0.13, 0.27, 0.43][i], 2.55);
  b.rotation.set(0, [-1.45, -1.72, -1.3, -1.62][i], 0);
  const lying = group(b, 0, 0, 0);
  lying.rotation.x = Math.PI / 2;
  const one = [...LIBRARY[[7, 2, 3, 8][i]]];
  one[6] = [0.13, 0.14, 0.16, 0.12][i];
  const inner = group(lying, 0, -one[5] / 2, -one[6] / 2);
  bookOf(one, inner, 0.52);
}

/* ---------- On the walls ---------- */
/** A frame of black oak with a mat and a print, behind it the wall. */
const framed = (parent, w, h, y, map, pw, ph) => {
  const oak = mat('#241c16', { kind: 'wood', fine: 1, bumpy: 0.6, roughness: 0.5 });
  for (const k of [-1, 1]) {
    box(w, 0.045, 0.06, oak, 0, y + (k * (h - 0.045)) / 2, 0, 0.006, parent);
    box(0.045, h - 0.09, 0.06, oak, (k * (w - 0.045)) / 2, y, 0, 0.006, parent);
  }
  box(w - 0.07, h - 0.07, 0.02, mat('#e9e5db', { kind: 'plaster', fine: 1.6, bumpy: 0.2, contrast: 0.2, roughness: 0.95 }), 0, y, -0.005, 0.002, parent);
  return printed(map, pw, ph, 0, y, 0.0065, parent);
};
const poster = thing('poster', -2.7, 4.87, -3.8);
framed(poster, 1.5, 1.05, -0.52, sign('</>', '#efece4', 1120, 720, 340, '#1a1c20'), 1.22, 0.78);
const blank = printed(sign('', '#efece4', 64, 64, 10), 1.22, 0.78, 0, -0.52, 0.0085, poster);
blank.visible = false;
const tags = [['<', black], ['/', blue], ['>', black]].map(([c, m], i) => {
  const o = letter3d(c, 0.62, m, poster, (i - 1) * 0.42, -0.52, 0);
  o.visible = false;
  return o;
});
framed(
  group(scene, -1.0, 4.35, -3.82),
  1.0,
  1.3,
  0,
  paint(900, 1200, (x, w, h) => {
    // A net of neurons, printed in two inks
    x.fillStyle = '#c8932c';
    x.fillRect(0, 0, w, h);
    const rows = [3, 5, 6, 5, 2].map((n, i) => Array.from({ length: n }, (_, k) => [130 + i * 160, 380 + (k - (n - 1) / 2) * 105]));
    x.strokeStyle = 'rgba(28,24,18,.5)';
    x.lineWidth = 2.5;
    rows.slice(1).forEach((row, i) => row.forEach(([a, b]) => rows[i].forEach(([c, d]) => (x.beginPath(), x.moveTo(a, b), x.lineTo(c, d), x.stroke()))));
    x.fillStyle = '#1c1812';
    rows.flat().forEach(([a, b]) => (x.beginPath(), x.arc(a, b, 19, 0, TAU), x.fill()));
    x.font = '900 330px Arial Black, Arial';
    x.textAlign = 'center';
    x.fillText('AI', w / 2, 1040);
    x.font = '600 34px Arial';
    x.fillText('LEARN  \u00b7  BUILD  \u00b7  REPEAT', w / 2, 1120);
  }),
  0.84,
  1.13
);
const clock = thing('clock', 0.75, 4.55, -3.8);
// Spun steel around a printed dial
const dialPicture = paint(1024, 1024, (x, w) => {
  x.fillStyle = '#efece4';
  x.fillRect(0, 0, w, w);
  x.translate(w / 2, w / 2);
  x.fillStyle = '#1b1c1f';
  for (let i = 0; i < 60; i++) {
    x.save();
    x.rotate((i / 60) * TAU);
    x.fillRect(i % 5 ? -2.5 : -7, -478, i % 5 ? 5 : 14, i % 5 ? 26 : 52);
    x.restore();
  }
  x.font = '600 100px Arial';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (let i = 1; i < 13; i++) x.fillText(i, Math.sin((i / 12) * TAU) * 352, -Math.cos((i / 12) * TAU) * 352 + 6);
});
const dial = put(new THREE.CircleGeometry(0.395, 96), mat('#ffffff', { map: dialPicture, roughness: 0.8, kind: 'plaster', fine: 2, bumpy: 0.1, contrast: 0.15 }), 0, 0, 0.012, clock);
void dial;
const rim = turned([[0.39, 0.0], [0.392, 0.055], [0.4, 0.07], [0.416, 0.072], [0.43, 0.06], [0.436, 0.02], [0.43, -0.03], [0, -0.03]], iron, 0, 0, 0, clock, 128);
rim.rotation.x = Math.PI / 2;
// The player draws the hands (window.clockAt), so that they show the real time
let hurrying = 0;
cylinder(0.02, 0.02, 0.02, plastic, 0, 0, 0.02, clock).rotation.x = Math.PI / 2;

const wire = new THREE.CatmullRomCurve3([V(-4.2, 5.62, -3.7), V(-2.4, 5.24, -3.7), V(-0.6, 5.48, -3.7), V(1.2, 5.24, -3.7), V(4.2, 5.62, -3.7)]);
put(new THREE.TubeGeometry(wire, 160, 0.0085, 8), rubber);
const bulbs = [];
for (let i = 1; i < 19; i++) {
  const p = wire.getPointAt(i / 19);
  const m = shine(['#ffd9a0', '#ffe6bd', '#ffcf8c'][i % 3], 2.1);
  cylinder(0.019, 0.022, 0.06, rubber, p.x, p.y - 0.035, p.z);
  turned([[0, -0.075], [0.018, -0.07], [0.034, -0.05], [0.038, -0.03], [0.03, -0.004], [0.018, 0.012]], m, p.x, p.y - 0.07, p.z, scene, 24).userData.noShadow = true;
  bulbs.push(m);
}

// His name on the left wall
const name = thing('sign', -4.3, 4.35, 1.75, Math.PI / 2);
const EM = 0.62;
const wide = [...'CHINMOY'].map((c) => (font.data.glyphs[c].ha * EM) / font.data.resolution);
let left = -wide.reduce((a, b) => a + b, 0) / 2;
const letters = [...'CHINMOY'].map((c, i) => {
  const o = letter3d(c, EM, signs3d[0], name, left + wide[i] / 2, 0, 0.07);
  left += wide[i];
  return o;
});
const under = box(3.3, 0.035, 0.035, signs3d[1], 0, -0.36, 0.05, 0.01, name);

/* ---------- Window ---------- */
const windowBox = thing('window', 3.05, 4.1, -3.8);
for (const k of [-1, 1]) {
  box(2.42, 0.13, 0.13, trim, 0, k * 1.03, -0.02, 0.012, windowBox);
  box(0.13, 1.94, 0.13, trim, k * 1.145, 0, -0.02, 0.012, windowBox);
}
// The view (view.js): the sky, and the town in front of it. By night another one shines through on top
const MARGIN = 0.07;
const view = await Promise.all(
  ['day-sky', 'night-sky', 'day-town', 'night-town'].map(async (file, i) => {
    const map = texture(await image(`/view/${file}.webp`));
    map.repeat.setScalar(1 - 2 * MARGIN);
    const o = lit(map, 2.05, 1.85, 0, 0, 0.024 + i * 0.0015, windowBox);
    Object.assign(o.material, { transparent: i > 0, depthWrite: !i });
    o.renderOrder = i - 9;
    return { map, material: o.material, dark: i % 2, near: i > 1 };
  })
);
let wind = 0;
/** What is far away goes along with the one who looks, as behind a real window. */
const lookOut = () => {
  const [x, y] = [camera.position.x - 3.05, camera.position.y - 4.1].map((v) => Math.tanh((v / Math.max(1, camera.position.z + 3.8)) * 1.6));
  for (const { map, material, dark, near } of view) {
    const k = near ? 0.045 : 0.06;
    map.offset.set(MARGIN - x * k - (near ? 0 : wind), MARGIN - y * k);
    material.opacity = dark ? night : near ? 1 - smooth(clamp(night * 2 - 1)) : 1;
    material.color.setScalar(dark ? 0.6 : 1);
  }
  const far = 2.05 / (1 - 2 * MARGIN);
  move(stars, (x * 0.06 + wind) * far, y * 0.06 * far * 0.9, 0);
};
// The moon, at night only
const stars = group(windowBox, 0, 0, 0.0262);
const moonlight = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  map: paint(1024, 1024, (x, w) => {
    const shineOf = x.createRadialGradient(w / 2, w / 2, w * 0.17, w / 2, w / 2, w * 0.5);
    shineOf.addColorStop(0, 'rgba(190,210,245,.42)');
    shineOf.addColorStop(0.35, 'rgba(150,180,235,.13)');
    shineOf.addColorStop(1, 'rgba(120,150,220,0)');
    x.fillStyle = shineOf;
    x.fillRect(0, 0, w, w);
    const d = x.getImageData(0, 0, w, w);
    const R = w * 0.19;
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const [a, b] = [(i - w / 2) / R, (j - w / 2) / R];
        const far = Math.hypot(a, b);
        if (far > 1.02) continue;
        // Dark seas, bright high land, a rim that turns away
        const sea = clamp((cloudy(a * 0.22 + 0.4, b * 0.22 + 0.5, 6, 6, 5, 5) - 0.44) * 4);
        const fine = cloudy(a * 0.5 + 0.5, b * 0.5 + 0.5, 22, 22, 8, 4);
        const v = (0.98 - sea * 0.27 - (fine - 0.5) * 0.24) * (1 - 0.28 * far ** 4);
        const k = clamp((1.02 - far) / 0.03);
        const at = (j * w + i) * 4;
        [252, 246, 230].forEach((c, n) => (d.data[at + n] = lerp(d.data[at + n], c * v, k)));
        d.data[at + 3] = Math.max(d.data[at + 3], 255 * k);
      }
    x.putImageData(d, 0, 0);
  }),
});
const moon = put(new THREE.PlaneGeometry(0.58, 0.58), moonlight, 0.54, 0.47, 0, stars);
moon.userData.noShadow = true;
moon.renderOrder = -7.5;
const sashes = [-1, 1].map((side) => {
  const g = group(windowBox, side * 1.03, 0, 0.055);
  for (const y of [-0.91, 0.91, 0]) box(1.0, y ? 0.085 : 0.035, y ? 0.06 : 0.04, trim, -side * 0.51, y, 0, 0.006, g);
  for (const x of [0.045, 0.975]) box(0.085, 1.9, 0.06, trim, -side * x, 0, 0, 0.006, g);
  rod([[-side * 0.94, -0.06, 0.035], [-side * 0.94, -0.06, 0.07], [-side * 0.94, 0.02, 0.075]], 0.012, brass, g);
  return g;
});
box(2.62, 0.055, 0.32, trim, 0, -1.11, 0.1, 0.012, windowBox);
box(2.5, 0.09, 0.05, trim, 0, -1.18, -0.01, 0.008, windowBox);
cylinder(0.02, 0.02, 3.35, brass, 0, 1.24, 0.2, windowBox).rotation.z = Math.PI / 2;
for (const k of [-1, 1]) {
  put(new THREE.SphereGeometry(0.042, 32, 20), brass, k * 1.7, 1.24, 0.2, windowBox);
  rod([[k * 1.2, 1.24, 0.2], [k * 1.2, 1.2, 0.08], [k * 1.2, 1.2, 0]], 0.012, brass, windowBox);
}
const curtains = [-1, 1].map((side) => {
  const g = group(windowBox, side * 1.42, 0, 0.2);
  const drape = new THREE.PlaneGeometry(0.62, 2.46, 120, 30);
  const p = drape.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const [x, y] = [p.getX(k), p.getY(k)];
    const low = 0.5 - y / 2.46;
    // Folds that open towards the floor
    const phase = (x / 0.62) * TAU * 5.5 + Math.sin(y * 1.3 + side) * 0.35;
    p.setXYZ(k, x * (0.92 + low * 0.2) + Math.sin(phase * 2) * 0.012, y, Math.sin(phase) * (0.045 + low * 0.03) + Math.sin(phase * 0.5 + 1) * 0.02 * low);
  }
  drape.computeVertexNormals();
  for (let k = 0; k < 7; k++) put(new THREE.TorusGeometry(0.034, 0.005, 8, 28), brass, -0.26 + k * 0.087, 1.235, 0, g).rotation.y = Math.PI / 2;
  put(drape, mat('#c4bba8', { kind: 'cloth', fine: 1.5, bumpy: 0.9, contrast: 1.1, roughness: 0.95, fuzz: 0.5, side: THREE.DoubleSide }), 0, 0, 0.02, g).userData = { i: 0, simple: new THREE.PlaneGeometry(0.62, 2.46) };
  return g;
});
const plane = group(windowBox, 0, 0, 0);
const paper = mat('#ffffff', { roughness: 0.8, side: THREE.DoubleSide, emissive: '#7f8b96', emissiveIntensity: DARK ? 0.25 : 0.9 });
{
  const shape = (points) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    g.computeVertexNormals();
    return put(g, paper, 0, 0, 0, plane);
  };
  shape([[0, 0, 0.36], [-0.27, 0.05, -0.28], [-0.02, 0, -0.28]]);
  shape([[0, 0, 0.36], [0.02, 0, -0.28], [0.27, 0.05, -0.28]]);
  shape([[0, 0, 0.36], [-0.02, 0, -0.28], [0, -0.1, -0.28]]);
  shape([[0, 0, 0.36], [0, -0.1, -0.28], [0.02, 0, -0.28]]);
  plane.visible = false;
}

/* ---------- Lamp ---------- */
const lamp = thing('lamp', 2.45, 1.83, -3.1);
const enamel = mat('#a8761c', { roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.15 });
turned([[0, 0], [0.235, 0], [0.24, 0.012], [0.232, 0.03], [0.06, 0.044], [0.035, 0.07], [0, 0.07]], enamel, 0, 0, 0, lamp, 96);
// Two pairs of rods, held by springs
const [KNEE, NECK] = [V(0.1, 1.0, 0), V(-0.56, 1.56, 0.1)];
for (const k of [-0.035, 0.035]) {
  rod([[k * 0.4, 0.06, k], [KNEE.x, KNEE.y, k]], 0.0115, enamel, lamp, 4);
  rod([[KNEE.x, KNEE.y, k], [NECK.x, NECK.y, NECK.z + k]], 0.0115, enamel, lamp, 4);
}
const spiral = (a, b, turns, wide) => rod(Array.from({ length: turns * 8 }, (_, i) => a.clone().lerp(b, i / (turns * 8 - 1)).add(V(Math.cos((i * Math.PI) / 4) * wide, 0, Math.sin((i * Math.PI) / 4) * wide)).toArray()), 0.0032, alu, lamp, turns * 24);
spiral(V(0.02, 0.2, 0), V(0.05, 0.52, 0), 15, 0.014);
spiral(V(0.02, 1.07, 0.01), V(-0.2, 1.255, 0.035), 13, 0.013);
for (const [p, w] of [[KNEE, 0.1], [NECK, 0.1], [V(0, 0.07, 0), 0.1]]) cylinder(0.03, 0.03, w, plastic, p.x, p.y, p.z, lamp).rotation.x = Math.PI / 2;
rod([[-0.16, 0.02, -0.12], [-0.2, 0.015, -0.3], [0.1, 0.01, -0.42], [0.2, -0.3, -0.5]], 0.01, rubber, lamp);
const shade = group(lamp, -0.6, 1.5, 0.14);
shade.rotation.z = -0.5;
turned([[0.045, 0.2], [0.06, 0.2], [0.07, 0.12], [0.1, 0.07], [0.17, 0.0], [0.24, -0.12], [0.262, -0.2], [0.268, -0.202]], mat('#a8761c', { roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.15, side: THREE.DoubleSide }), 0, 0, 0, shade, 96);
turned([[0.04, 0.17], [0.09, 0.065], [0.16, -0.006], [0.23, -0.124], [0.253, -0.2]], lantern('#e8e2d4', '#ffdf9e', 1.1, { roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, shade, 96);
turned([[0, 0.27], [0.03, 0.268], [0.045, 0.25], [0.05, 0.19], [0, 0.19]], plastic, 0, 0, 0, shade, 48);
const bulb = shine('#fff6d8', 2.4);
const bulbBall = turned([[0, -0.125], [0.03, -0.12], [0.055, -0.095], [0.062, -0.065], [0.054, -0.03], [0.03, 0.01], [0.026, 0.05], [0, 0.05]], bulb, 0, 0, 0, shade, 40);
bulbBall.userData.noShadow = true;
const bulbMiddle = group(shade, 0, -0.07, 0);
// A small succulent in a clay pot
const clay = mat('#9a5a3c', { kind: 'plaster', fine: 1.2, bumpy: 0.8, contrast: 0.8, roughness: 0.92, side: THREE.DoubleSide });
turned([[0, 0], [0.085, 0], [0.108, 0.17], [0.124, 0.172], [0.128, 0.24], [0.114, 0.242], [0.108, 0.2], [0, 0.2]], clay, 2.72, 1.832, -2.0);
turned([[0, 0.205], [0.106, 0.2]], mat('#2a1c12', { kind: 'rug', fine: 1.4, roughness: 1, side: THREE.DoubleSide }), 2.72, 1.832, -2.0);
for (let i = 0; i < 22; i++) {
  const l = put(leafOf(0.3 - i * 0.004, 0.07, 0.5 - i * 0.02), leaf[i % 2], 2.72, 2.03, -2.0);
  l.rotation.set(0, i * 2.4, 0.75 - i * 0.034, 'YXZ');
}

/* ---------- Plant ---------- */
const plant = thing('plant', -3.7, 0.05, 3.05);
turned([[0, 0.02], [0.27, 0.02], [0.3, 0.05], [0.4, 0.4], [0.425, 0.68], [0.42, 0.7], [0.395, 0.7], [0.385, 0.62]], mat('#8f8b84', { kind: 'plaster', fine: 0.9, bumpy: 1.4, contrast: 1.6, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0, plant, 96);
turned([[0, 0], [0.38, 0], [0.4, 0.035], [0.385, 0.035], [0.37, 0.015], [0, 0.015]], iron, 0, 0, 0, plant);
cylinder(0.388, 0.388, 0.02, mat('#2a1c12', { kind: 'rug', fine: 0.8, bumpy: 1.4, contrast: 2, roughness: 1 }), 0, 0.635, 0, plant);
const leaves = [];
for (let i = 0; i < 28; i++) {
  const a = i * 2.4;
  const g = group(plant, Math.cos(a) * 0.07, 0.68, Math.sin(a) * 0.07);
  const lean = 0.95 - i * 0.03;
  g.rotation.set(0, -a, 0);
  const inner = group(g, 0, 0, 0);
  inner.rotation.z = -lean;
  const long = 0.75 + i * 0.022;
  cylinder(0.012, 0.018, long * 0.7, leaf[0], 0, long * 0.35, 0, inner);
  put(leafOf(0.78 + (i % 4) * 0.05, 0.36, 0.42), leaf[i % 3 ? 0 : 1], 0, long * 0.62, 0, inner).rotation.y = Math.PI;
  leaves.push([g, inner, lean]);
}
const petalOf = (long, broad) => {
  const g = new THREE.PlaneGeometry(1, 1, 14, 20);
  return shaped(g, (a, b) => {
    const [u, v] = [a * 2, b + 0.5];
    const half = Math.sin(Math.PI * Math.min(0.999, v * 0.93 + 0.05)) ** 0.75 * broad * 0.5;
    // Cupped at the heart, bent back at the tip, a wavy rim
    return [u * half, long * v * (1 - 0.18 * v), 0.16 * long * Math.sin(v * 2.4) - 0.3 * long * v ** 3 + (u * half) ** 2 * 2.2 + Math.sin(v * 15 + u * 3) * 0.004 * Math.abs(u) * v];
  });
};
const petals = [['#e9e2dc', '#cf9db0'], ['#d98ba2', '#a63d62'], ['#efe3d2', '#dba46a']].map(([rim, heart]) =>
  mat('#ffffff', {
    kind: 'leaf', fine: 0.7, bumpy: 0.35, contrast: 0.3, roughness: 0.6, fuzz: 0.25, side: THREE.DoubleSide,
    map: paint(256, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, heart);
      g.addColorStop(0.55, rim);
      g.addColorStop(1, rim);
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.strokeStyle = heart;
      x.globalAlpha = 0.28;
      for (let i = -6; i <= 6; i++) (x.beginPath(), (x.lineWidth = 2), x.moveTo(w / 2 + i * 6, h), x.quadraticCurveTo(w / 2 + i * 17, h * 0.5, w / 2 + i * 15, h * 0.14), x.stroke());
    }),
  })
);
const stem = mat('#4d7a3c', { kind: 'leaf', roughness: 0.6 });
const pollen = mat('#c98a22', { kind: 'rug', fine: 2, roughness: 0.95 });
const flowers = [[-0.32, 1.95, 0.35, 0.15], [0.12, 2.3, 0.1, 0.05], [0.4, 1.85, 0.42, -0.2]].map(([x, y, z, lean], n) => {
  const g = group(plant, x, y, z);
  const head = group(g, 0, 0, 0);
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i < 6; i++) {
      const p = put(petalOf(0.2 - ring * 0.045, 0.13), petals[n], 0, 0, 0.012 * ring, head);
      p.rotation.set(0.3 + ring * 0.42, 0, 0);
      const holder = group(head, 0, 0, 0);
      holder.rotation.z = ((i + ring * 0.5) / 6) * TAU + lean;
      holder.add(p);
    }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const out = 0.008 + i * 0.0032;
    rod([[Math.cos(a) * out * 0.4, Math.sin(a) * out * 0.4, 0.01], [Math.cos(a) * out, Math.sin(a) * out, 0.075]], 0.0022, stem, head, 4);
    put(new THREE.SphereGeometry(0.008, 10, 8), pollen, Math.cos(a) * out, Math.sin(a) * out, 0.08, head);
  }
  rod([[0, 0, 0], [0, -0.1, -0.05], [-x * 0.25, -0.35, -0.1], [-x * 0.5, -0.75, -0.12]], 0.008, stem, g);
  g.visible = false;
  return g;
});

/* ---------- Sofa, side table, floor lamp ---------- */
const sofa = thing('sofa', -3.55, 0, 0.15);
box(1.35, 0.5, 2.5, sofaCloth, 0, 0.46, 0, 0.09, sofa);
box(0.36, 1.2, 2.5, sofaCloth, -0.55, 0.83, 0, 0.13, sofa);
for (const z of [-1.27, 1.27]) box(1.35, 0.84, 0.32, sofaCloth, 0, 0.6, z, 0.13, sofa);
for (const z of [-0.55, 0.55]) cushionOf(0.36, 0.72, 1.08, sofaCloth, -0.3, 1.18, z, sofa, 0.4).rotation.z = 0.16;
for (const x of [-0.52, 0.52]) for (const z of [-1.2, 1.2]) cylinder(0.042, 0.024, 0.22, woodUp, x, 0.13, z, sofa);
const seats = [-0.55, 0.55].map((z) => cushionOf(1.02, 0.34, 1.12, sofaCloth, 0.15, 0.82, z, sofa, 0.32));
const pillows = [[yellow, 0.72], [white, -0.72], [red, -0.38]].map(([m, z], i) => {
  const o = cushionOf(0.3, 0.62, 0.62, mat(['#a9803a', '#cfc6b3', '#8c4330'][i], { kind: 'cloth', fine: 2, bumpy: 1.1, roughness: 0.95, fuzz: 0.6 }), 0.0 + (i === 2 ? 0.16 : 0), 1.24 - (i === 2 ? 0.04 : 0), z, sofa, 0.8);
  o.rotation.set(i === 2 ? 0.5 : 0, 0, 0.3);
  return o;
});
// A knitted blanket thrown over the arm, with a fringe
const wool = mat('#c9bfa9', { kind: 'rug', fine: 0.75, bumpy: 1.1, contrast: 1.2, roughness: 1, fuzz: 1, side: THREE.DoubleSide });
const throwOver = shaped(new THREE.PlaneGeometry(0.86, 1.5, 60, 90), (x, y) => {
  // Along y: up the inner side, over the arm, down the outer side
  const s = y + 0.55;
  const r = 0.185;
  const bend = Math.PI * r;
  const fold = Math.sin(x * 13 + y * 1.2) * 0.012 + Math.sin(x * 29 + 1) * 0.004;
  const [z, up] = s < 0 ? [-r, s] : s > bend ? [r, bend - s] : [-Math.cos(s / r) * r, Math.sin(s / r) * r * 0.75];
  return [x + Math.sin(y * 5) * 0.008, 0.9 + up + fold * 0.6, z + Math.sign(z || 1) * (0.012 + fold * (s > bend ? 1.6 : 0.6))];
});
put(throwOver, wool, 0.14, 0, 1.27, sofa).userData.simple = new THREE.BoxGeometry(0.86, 0.05, 0.4).translate(0, 1.05, 0);
for (let i = 0; i < 36; i++) rod([[-0.28 + i * 0.024, 0.545, 1.468], [-0.28 + i * 0.024 + Math.sin(i * 3) * 0.006, 0.47, 1.472 + Math.cos(i * 5) * 0.006]], 0.0055, wool, sofa, 3);
turned([[0, 0.045], [0.27, 0.045], [0.275, 0.055], [0.265, 0.075], [0.03, 0.085], [0.016, 0.11], [0, 0.11]], brass, -3.95, 0, -1.75);
cylinder(0.014, 0.014, 2.25, brass, -3.95, 1.2, -1.75);
for (const k of [0, 1, 2]) rod([[-3.95, 2.52, -1.75], [-3.95 + Math.cos(k * 2.094) * 0.22, 2.59, -1.75 + Math.sin(k * 2.094) * 0.22]], 0.005, brass, scene, 3);
put(new THREE.TorusGeometry(0.221, 0.006, 8, 64), brass, -3.95, 2.61, -1.75).rotation.x = Math.PI / 2;
put(new THREE.TorusGeometry(0.341, 0.006, 8, 64), brass, -3.95, 2.19, -1.75).rotation.x = Math.PI / 2;
put(new THREE.CylinderGeometry(0.22, 0.34, 0.42, 44, 1, true), lantern('#efe6d3', '#ffa04a', 0.5, { kind: 'cloth', fine: 1.8, bumpy: 0.6, side: THREE.DoubleSide, roughness: 0.95 }), -3.95, 2.4, -1.75);
put(new THREE.SphereGeometry(0.065, 24, 16), shine('#fff2cc', 2), -3.95, 2.36, -1.75).userData.noShadow = true;

const [TX, TZ] = [-0.75, 1.0];
turned([[0, 0.735], [0.7, 0.735], [0.72, 0.748], [0.722, 0.76], [0.715, 0.766], [0, 0.766]], wood, TX, 0, TZ, scene, 128);
rod([[TX + 0.5, 0.77, TZ - 0.42], [TX + 0.44, 0.772, TZ - 0.3], [TX + 0.3, 0.772, TZ - 0.34], [TX + 0.18, 0.775, TZ - 0.24]], 0.007, rubber);
cylinder(0.05, 0.05, 0.62, black, TX, 0.4, TZ);
cylinder(0.36, 0.4, 0.04, black, TX, 0.13, TZ);
const pad = new THREE.Group();
pad.position.set(TX + 0.3, 0.802, TZ + 0.42);
pad.rotation.y = 0.9;
scene.add(pad);
const padShell = mat('#25272b', { kind: 'plaster', fine: 3, bumpy: 0.25, contrast: 0.1, roughness: 0.55 });
put(shaped(new THREE.SphereGeometry(1, 72, 40), (x, y, z) => {
  // Two grips that point back, a waist between them
  const grip = Math.abs(x) ** 2.2;
  return [x * 0.165, y * (0.034 + grip * 0.012) - grip * 0.012 * z, z * (0.07 + grip * 0.045) + grip * 0.05];
}), padShell, 0, 0, 0, pad);
for (const [x, z] of [[-0.052, 0.035], [0.052, 0.035]]) {
  cylinder(0.022, 0.024, 0.012, rubber, x, 0.034, z, pad);
  cylinder(0.008, 0.008, 0.03, rubber, x, 0.045, z, pad);
  turned([[0, 0.066], [0.013, 0.067], [0.0185, 0.064], [0.0185, 0.058], [0, 0.056]], rubber, x, 0, z, pad, 32);
}
for (const [a, b] of [[0.045, 0.012], [0.012, 0.045]]) box(a, 0.012, b, rubber, -0.1, 0.035, -0.015, 0.003, pad);
['#7a8a5a', '#9a4a3c', '#4a6a8c', '#a08a4a'].forEach((c, i) => cylinder(0.0085, 0.0085, 0.012, mat(c, { roughness: 0.3, clearcoat: 1 }), 0.1 + Math.cos((i * Math.PI) / 2) * 0.021, 0.036, -0.015 + Math.sin((i * Math.PI) / 2) * 0.021, pad));
const laptop = thing('laptop', TX - 0.08, 0.79, TZ - 0.1, 0.55);
const shell = mat('#8e9297', { kind: 'metal', fine: 1.6, bumpy: 0.08, contrast: 0.1, metalness: 0.9, roughness: 0.48 });
box(0.82, 0.022, 0.57, shell, 0, -0.01, 0, 0.009, laptop);
box(0.7, 0.003, 0.25, rubber, 0, 0.0015, -0.085, 0.001, laptop);
const flatKey = mat('#1d1e21', { roughness: 0.6 });
for (let r = 0; r < 5; r++)
  for (let k = 0; k < 14; k++) {
    if (r === 4 && k > 3 && k < 9) continue;
    box(0.043, 0.006, r ? 0.042 : 0.024, flatKey, -0.318 + k * 0.049, 0.004, -0.19 + r * 0.05 + (r ? 0 : 0.008), 0.002, laptop);
  }
box(0.24, 0.006, 0.042, flatKey, 0.0, 0.004, 0.01, 0.002, laptop);
box(0.3, 0.002, 0.18, mat('#989ca1', { roughness: 0.35, metalness: 0.6 }), 0, 0.0012, 0.155, 0.001, laptop);
const lid = group(laptop, 0, 0.004, -0.28);
box(0.82, 0.555, 0.013, shell, 0, 0.28, -0.007, 0.006, lid);
box(0.808, 0.543, 0.004, rubber, 0, 0.28, 0.0005, 0.002, lid);
const laptopScreen = lit(display3[2].map, 0.77, 0.488, 0, 0.29, 0.0035, lid);
const signs = [['</>', blue], ['{ }', brass], ['( )', ceramic], ['< >', alu]].map(([c, m]) => {
  const o = letter3d(c, 0.24, m, laptop, 0, 0.3, -0.1, 0.35);
  o.visible = false;
  return o;
});

/* ---------- Server ---------- */
const server = thing('server', 3.6, 0.05, 0.9);
const rack = mat('#1b1c1f', { kind: 'plaster', fine: 2.2, bumpy: 0.3, contrast: 0.15, metalness: 0.35, roughness: 0.52 });
for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.38]) cylinder(0.04, 0.045, 0.05, rubber, x, 0.025, z, server);
box(1.12, 0.05, 1.02, rack, 0, 1.875, -0.04, 0.01, server);
box(1.12, 0.05, 1.02, rack, 0, 0.075, -0.04, 0.01, server);
box(1.08, 1.78, 0.03, rack, 0, 0.975, -0.53, 0.006, server);
// Sides with rows of slots to breathe through
const vents = paint(1024, 2048, (x, w, h) => {
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#1c1c1c';
  for (const top of [220, 1240]) for (let i = 0; i < 26; i++) for (const left of [170, 560]) (x.beginPath(), x.roundRect(left, top + i * 22, 290, 10, 5), x.fill());
});
for (const side of [-1, 1]) {
  box(0.03, 1.78, 1.0, rack, side * 0.545, 0.975, -0.04, 0.006, server);
  put(new THREE.PlaneGeometry(0.92, 1.7), mat('#1b1c1f', { map: vents, kind: 'plaster', fine: 2.2, bumpy: 0.3, contrast: 0.15, roughness: 0.52 }), side * 0.5608, 0.975, -0.04, server).rotation.y = (side * Math.PI) / 2;
  box(0.05, 1.76, 0.03, iron, side * 0.505, 0.975, 0.455, 0.005, server);
}
const holes = paint(512, 256, (x, w, h) => {
  x.fillStyle = '#8f9399';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#08090a';
  for (let j = 0; j < 14; j++) for (let i = 0; i < 28; i++) (x.beginPath(), x.arc(i * 19 + (j % 2) * 9.5 + 5, j * 18.5 + 8, 7, 0, TAU), x.fill());
});
const faceSteel = mat('#4a4e54', { kind: 'metal', fine: 1, bumpy: 0.35, contrast: 0.7, metalness: 0.8, roughness: 0.42 });
const slot = mat('#24262a', { kind: 'metal', fine: 0.9, bumpy: 0.3, metalness: 0.6, roughness: 0.5 });
const LEDS = ['#35e08d', '#35e08d', '#ffb547'].map((c) => new THREE.Color(c));
const slots = Array.from({ length: 5 }, (_, i) => {
  const g = group(server, 0, 0.29 + i * 0.335, 0.45);
  box(0.95, 0.3, 0.8, slot, 0, 0, -0.41, 0.004, g);
  box(0.96, 0.3, 0.012, faceSteel, 0, 0, 0, 0.003, g);
  for (const side of [-1, 1]) {
    rod([[side * 0.455, -0.1, 0.005], [side * 0.455, -0.1, 0.045], [side * 0.455, 0.1, 0.045], [side * 0.455, 0.1, 0.005]], 0.009, alu, g, 40);
  }
  // Two rows of drives, each with a latch and a light
  const n = i % 2 ? 4 : 6;
  const wide = 0.6 / n;
  for (let row = 0; row < 2; row++)
    for (let k = 0; k < n; k++) {
      const [x, y] = [-0.2 + (k + 0.5) * wide - 0.02, row ? 0.068 : -0.068];
      box(wide - 0.012, 0.118, 0.022, slot, x, y, 0.008, 0.004, g);
      put(new THREE.PlaneGeometry(wide - 0.05, 0.05), mat('#ffffff', { map: holes, roughness: 0.6 }), x, y - 0.02, 0.0196, g);
      box(wide - 0.045, 0.012, 0.01, alu, x, y + 0.032, 0.022, 0.003, g);
    }
  put(new THREE.PlaneGeometry(0.1, 0.1), mat('#ffffff', { map: holes, roughness: 0.6 }), -0.32, -0.05, 0.0068, g);
  const dots = Array.from({ length: 3 }, (_, k) => {
    const o = put(new THREE.SphereGeometry(0.0125, 14, 10), new THREE.MeshBasicMaterial({ color: LEDS[(i + k) % 3] }), -0.36 + k * 0.045, 0.07, 0.008, g);
    o.userData.noShadow = true;
    return o;
  });
  return [g, dots];
});

/* ---------- Robots that live here ---------- */
// Moulded plastic and painted metal, lit by the room like everything else
const shellWhite = mat('#c6c8cb', { roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, fine: 1, bumpy: 0.5 });
const shellBlue = mat('#2c6fa8', { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1, metalness: 0.25, fine: 1, bumpy: 0.5 });
const visor = mat('#05070b', { roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 });
const eyeLight = new THREE.MeshBasicMaterial({ color: '#8fdcff' });
/** A soft blue shine around a light. */
const glowOf = (wide, x, y, z, parent) => {
  const o = put(new THREE.PlaneGeometry(wide, wide), new THREE.MeshBasicMaterial({ map: puff, color: '#1e8fe0', transparent: true, depthWrite: false, opacity: 0.5, blending: THREE.AdditiveBlending }), x, y, z, parent);
  o.userData.noShadow = true;
};
/** Middle of the robot at the middle of the group, `tall` high. `raised`: which arm waves. */
const robotOf = (name, x, y, z, tall, turnBy, raised = 1) => {
  const g = thing(name, x, y, z, turnBy);
  const r = group(g, 0, -0.5 * tall, 0);
  r.scale.setScalar(tall);
  const oval = (a, b, c, m, px, py, pz, p = r) => put(shaped(new THREE.SphereGeometry(1, 56, 40), (u, v, w) => [Math.sign(u) * Math.abs(u) ** 0.82 * a, Math.sign(v) * Math.abs(v) ** 0.86 * b, Math.sign(w) * Math.abs(w) ** 0.9 * c]), m, px, py, pz, p);
  // Two shells that meet in a dark seam, a light on the chest
  const half = (from, to, k, m) => put(shaped(new THREE.SphereGeometry(1, 72, 32, 0, TAU, from, to - from), (u, v, w) => [Math.sign(u) * Math.abs(u) ** 0.9 * 0.185 * k, Math.sign(v) * Math.abs(v) ** 0.86 * 0.215 * k, Math.sign(w) * Math.abs(w) ** 0.92 * 0.16 * k]), m, 0, 0.235, 0, r);
  half(0, 1.53, 1, shellWhite);
  half(1.45, 1.7, 0.975, rubber);
  half(1.6, Math.PI, 1, shellBlue);
  const lampOn = group(r, 0, 0.325, 0.153);
  lampOn.rotation.x = -0.32;
  put(new THREE.TorusGeometry(0.031, 0.007, 14, 48), alu, 0, 0, 0, lampOn);
  put(new THREE.CircleGeometry(0.028, 32), eyeLight, 0, 0, 0.003, lampOn).userData.noShadow = true;
  cylinder(0.07, 0.085, 0.05, rubber, 0, 0.445, 0, r);
  const head = group(r, 0, 0.64, 0);
  head.rotation.z = 0.05;
  oval(0.27, 0.205, 0.19, shellWhite, 0, 0, 0, head);
  oval(0.215, 0.145, 0.12, visor, 0, -0.008, 0.088, head);
  put(new THREE.TorusGeometry(1, 0.03, 12, 80), shellBlue, 0, -0.008, 0.115, head).scale.set(0.213, 0.143, 0.2);
  const eyes = [];
  let lifted;
  for (const side of [-1, 1]) {
    const eye = put(new THREE.SphereGeometry(1, 32, 24).scale(0.027, 0.04, 0.006), eyeLight, side * 0.083, 0.012, 0.203, head);
    glowOf(0.17, side * 0.083, 0.012, 0.211, head);
    eye.rotation.y = side * 0.2;
    eye.userData.noShadow = true;
    eyes.push(eye);
    cylinder(0.075, 0.075, 0.05, shellBlue, side * 0.27, 0, 0, head).rotation.z = Math.PI / 2;
    cylinder(0.045, 0.045, 0.06, shellWhite, side * 0.278, 0, 0, head).rotation.z = Math.PI / 2;
    rod([[side * 0.275, 0.05, 0], [side * 0.285, 0.16, 0], [side * 0.3, 0.235, 0]], 0.013, shellBlue, head);
    put(new THREE.SphereGeometry(0.02, 20, 14), shellWhite, side * 0.302, 0.245, 0, head);
    const arm = group(r, side * 0.185, 0.35, 0);
    arm.rotation.z = side * (side === raised ? 2.15 : 0.65);
    if (side === raised) (lifted = arm).userData.up = arm.rotation.z;
    put(new THREE.SphereGeometry(0.045, 24, 16), rubber, 0, 0, 0, arm);
    oval(0.05, 0.11, 0.055, shellBlue, 0, -0.11, 0, arm);
    oval(0.046, 0.055, 0.05, shellWhite, 0, -0.21, 0, arm);
  }
  g.userData = { ...g.userData, head, eyes, arm: lifted };
  const smile = put(new THREE.TorusGeometry(0.03, 0.006, 8, 28, Math.PI), eyeLight, 0, -0.045, 0.204, head);
  smile.rotation.z = Math.PI;
  glowOf(0.12, 0, 0.327, 0.182, r);
  smile.userData.noShadow = true;
  return g;
};
const GUARD = 1.9 + 0.475;
const guard = robotOf('robot', 3.6, GUARD, 0.9, 0.95, 0.62);
const reader = robotOf('robot', -3.92, 4.346 + 0.35, -0.72, 0.7, 1.05, -1);

/* ---------- The screen breaks into squares that fly past ---------- */
const [NX, NY] = [28, 16];
const bits = [];
const facePaper = new THREE.MeshBasicMaterial({ map: portrait, side: THREE.DoubleSide });
for (let i = 0; i < NX; i++)
  for (let j = 0; j < NY; j++) {
    const g = new THREE.PlaneGeometry(SW / NX, SH / NY);
    const uv = g.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, (i + uv.getX(k)) / NX, (j + uv.getY(k)) / NY);
    const o = put(g, facePaper, 0, 0, 0);
    o.userData = { noShadow: true, x: ((i + 0.5) / NX - 0.5) * SW, y: ((j + 0.5) / NY - 0.5) * SH, out: rnd(), spin: V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), side: rnd() * 6.283 };
    o.visible = false;
    bits.push(o);
  }

/* ---------- The film ---------- */
// Position, where it looks, lens, roll
const near = (d) => [SX, SY, SZ + d, SX, SY, SZ, 30, 0];
const shot = path([
  [0, [12.4, 8.9, 16.2, -0.1, 2.3, -0.5, TALL ? 50 : 28, 0]],
  [STOP, TALL ? [10.3, 7.6, 12.6, -0.5, 2.1, -0.4, 57, 0] : [10.3, 7.4, 12.4, -0.25, 2.3, -0.75, 30, 0], 'stop'],
  [0.29, [4.9, 3.7, 6.4, -1.9, 1.7, -0.6, TALL ? 56 : 38, 0.05]],
  [0.39, [0.7, 2.7, 4.1, -3.3, 2.2, -0.9, TALL ? 58 : 42, 0.02]],
  [0.48, [-1.3, 3.0, 2.3, -1.2, 2.7, -3.2, TALL ? 56 : 42, -0.04]],
  [0.58, [-1.5, 2.95, 0.35, 0.05, 2.65, -3.0, TALL ? 50 : 40, -0.05]],
  [0.68, [-0.35, 3.0, -0.2, 0.22, 2.94, -3.0, 36, -0.01]],
  [0.79, near(2.72), 'stop'],
  [0.845, near(2.62)],
  [1, near(1.5)],
]);
const HOME = V(1.35, 0.98, 2.1);
let night = DARK;
let close = 0;

/* ---------- What the things do. a: 0 to 1 while it happens, q: 0 to 1 again and again after that ---------- */
const from = (o) => (o.userData.rest ??= { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() });
const move = (o, x = 0, y = 0, z = 0) => o.position.copy(from(o).p).add(V(x, y, z));
const turn = (o, x = 0, y = 0, z = 0) => {
  const { r } = from(o);
  o.rotation.set(r.x + x, r.y + y, r.z + z);
};
const size = (o, s, sy = s, sz = s) => o.scale.set(from(o).s.x * s, from(o).s.y * sy, from(o).s.z * sz);
const ACTS = {
  // [camera, target, lens], what happens
  monitor: [[1.5, 3.55, 1.7], [SX + 0.05, 2.95, -2.6], 42, (a, q) => {
    screen.uniforms.dark.value = 1 - 0.55 * smooth(a * 2);
    pages.forEach((g, i) => {
      const k = turnOf(a, i, 6, 0.6);
      const e = spring(k);
      g.visible = k > 0;
      g.position.set(((i % 3) - 1) * 0.96 * e, (i < 3 ? 0.36 : -0.36) * e + wave(q, i / 6) * 0.025, 0.03 + e * (0.55 + (i % 3 === 1 ? 0 : 0.16)));
      g.rotation.set(wave(q, i / 6 + 0.2) * 0.03, ((i % 3) - 1) * -0.28 * e + (1 - k) * 1.2, 0);
      g.scale.setScalar(0.15 + 0.85 * smooth(k));
    });
  }],
  keyboard: [[0.35, 3.3, -0.15], [0.2, 1.95, -2.05], 42, (a, q) => {
    for (const [o, k, r] of keys) {
      const first = clamp((a * 1.6 - (k / 14) * 0.7) / 0.5);
      move(o, 0, Math.sin(first * Math.PI) * 0.22 + smooth(a * 2 - 1) * 0.035 * (1 + wave(q, -k / 14 - r * 0.06)), 0);
    }
    move(mouse, wave(q) * 0.03 * a, 0, Math.sin(a * Math.PI) * -0.12);
  }],
  mug: [[-0.35, 2.75, -0.15], [-1.0, 2.24, -2.0], 38, (a, q) => {
    move(mug, 0, Math.sin(clamp(a * 1.5) * Math.PI) * 0.42, 0);
    turn(mug, 0, smooth(a * 1.4) * TAU, Math.sin(clamp(a * 1.5) * TAU) * 0.16);
    const squash = Math.sin(clamp((a - 0.66) / 0.3) * Math.PI) * 0.12;
    size(mug, 1 + squash, 1 - squash);
    steamAt(a < 1 ? a : q, 1 + 0.5 * smooth(a));
    steam.position.copy(mug.position).add(V(0, 0.288, 0));
  }],
  laptop: [[0.7, 2.05, 3.75], [-0.72, 1.3, 0.95], 36, (a, q) => {
    turn(lid, Math.sin(clamp(a * 1.8) * Math.PI) * 1.35, 0, 0);
    signs.forEach((o, i) => {
      const k = turnOf(clamp(a * 1.8 - 0.8), i, 4, 0.6);
      const e = spring(k);
      o.visible = k > 0;
      o.position.set((i - 1.5) * 0.4 * e, 0.3 + (0.42 + (i % 2) * 0.22) * e + wave(q, i / 4) * 0.03, -0.1 + 0.12 * e);
      o.rotation.set(0, (1 - e) * 5 + wave(q, i / 4) * 0.2, 0);
      o.scale.setScalar(0.1 + 0.9 * clamp(e));
    });
  }],
  books: [[-0.15, 4.0, -0.75], [-3.3, 3.72, -1.6], 40, (a, q) => {
    books.forEach((b, i) => {
      const k = turnOf(a, i % 9, 9, 0.4);
      move(b, Math.sin(k * Math.PI) * 0.22, 0, 0);
    });
    const out = smooth(a * 1.7);
    const open = spring(a * 1.9 - 0.9);
    const show = smooth(a * 1.9 - 0.9);
    tome.position.set(lerp(-3.95, -2.45, out), lerp(3.25, 3.2, out) + wave(q) * 0.03 * show, lerp(-1.34, -1.55, out));
    tome.rotation.set(-0.12 * show, Math.PI / 2 - 0.12 * out, wave(q) * 0.02 * show);
    tome.scale.setScalar(1 + out * 0.45);
    half[0].rotation.y = (1 - (a ? open : 0)) * 1.571 + 0.12 * show;
    half[1].rotation.y = -(1 - (a ? open : 0)) * 1.571 - 0.12 * show;
    sheets.forEach((g, i) => {
      const k = (q * 1 + i / 3) % 1;
      g.visible = show > 0.9;
      g.rotation.y = -0.14 - smooth(k * 1.6) * (Math.PI - 0.28);
      g.scale.z = Math.cos(g.rotation.y) || 0.01;
      g.children.forEach((o, side) => (o.visible = side === (g.scale.z < 0 ? 1 : 0)));
    });
  }],
  server: [[5.1, 2.55, 4.9], [3.55, 1.12, 1.0], 36, (a, q) => {
    slots.forEach(([g, dots], i) => {
      const e = spring(turnOf(a, 4 - i, 5, 0.5));
      move(g, 0, 0, (a ? e : 0) * (0.2 + 0.08 * (1 + wave(q, i / 5))));
      dots.forEach((o, k) => {
        const on = a < 0.2 || Math.floor((q * 6 + i * 2.3 + k * 1.4) % 3) !== 0;
        o.material.color.copy(LEDS[(i + k + (a > 0.2 ? Math.floor(q * 3) : 0)) % 3]).multiplyScalar(on ? 1 : 0.12);
        o.scale.setScalar(1 + 0.45 * smooth(a));
      });
    });
    guard.position.y = GUARD + Math.abs(Math.sin(a * Math.PI * 3)) * 0.12 * (1 - a);
  }],
  robot: [[5.6, 3.5, 4.4], [3.6, 2.75, 0.9], 34, (a, q) => {
    const k = clamp(a * 1.25);
    const hover = smooth(a * 1.6);
    const spin = smooth(k) * TAU * 2;
    guard.position.y = GUARD + Math.sin(k * Math.PI) * 0.7 + hover * (0.28 + wave(q) * 0.06);
    guard.scale.setScalar(1 + hover * 0.35);
    guard.rotation.set(0, 0.62 + spin, wave(q, 0.25) * 0.1 * hover);
  }],
  lamp: [[5.2, 4.7, 6.2], [0.75, 2.55, -2.2], 38, (a, q) => {
    // On by day, off by night
    night = Math.abs(DARK - smooth(a * 1.5 - 0.15));
    turn(shade, 0, 0, Math.sin(clamp(a * 1.2) * TAU) * 0.35 * (1 - a));
    bulbs.forEach((m, i) => (m.userData.twinkle = 1 + night * 0.55 * wave(q * 2, i * 0.37)));
  }],
  plant: [[-0.9, 2.75, 6.7], [-3.65, 1.42, 3.05], 36, (a, q) => {
    const grow = a === 0 ? 1 : a < 0.25 ? 1 - 0.6 * smooth(a * 4) : 0.4 + 0.75 * spring((a - 0.25) / 0.6);
    leaves.forEach(([g, inner, lean], i) => {
      g.scale.setScalar(grow);
      inner.rotation.z = -lean - (a > 0 ? wave(q, i * 0.13) * 0.05 * a : 0);
    });
    flowers.forEach((g, i) => {
      const e = spring(clamp((a - 0.6 - i * 0.08) / 0.24));
      g.visible = a > 0.6 + i * 0.08;
      g.scale.setScalar(Math.max(0.01, e * 1.7));
      g.rotation.set(-0.15, 0.5, (1 - e) * 4 + wave(q, i / 3) * 0.12);
    });
  }],
  window: [[1.9, 4.35, 1.7], [2.85, 4.02, -3.6], 40, (a, q) => {
    curtains.forEach((g, i) => {
      const away = Math.sin(clamp(a * 1.3) * Math.PI) * 0.1;
      for (const o of g.children) move(o, 0, 0, wave(q, (o.userData.i ?? 0) / 6 + i / 2) * 0.035 * smooth(a));
      move(g, (i ? 1 : -1) * away, 0, 0);
    });
    sashes.forEach((g, i) => (g.rotation.y = (i ? 1 : -1) * 1.75 * spring(a * 1.6 - 0.1) * (a ? 1 : 0)));
    wind = wave(q) * 0.008 * smooth(a);
    plane.visible = a > 0.35;
    const enter = smooth((a - 0.35) / 0.65);
    const at = (s) => V(Math.cos(s * TAU) * 0.95 - 0.25, Math.sin(s * TAU * 2) * 0.2 + 0.1, 1.25 + Math.sin(s * TAU) * 0.55);
    const start = V(0.2, 0.1, 0.1);
    const s = q + 0.02;
    plane.position.copy(start).lerp(at(q), enter);
    const ahead = start.clone().lerp(at(s), Math.min(1, enter + 0.02));
    plane.lookAt(ahead.applyMatrix4(windowBox.matrixWorld));
    plane.rotateZ(Math.sin(q * TAU) * 0.4);
    plane.scale.setScalar(0.3 + 0.95 * enter);
  }],
  sign: [[0.5, 4.75, 2.1], [-4.2, 4.3, 1.75], 42, (a, q) => {
    letters.forEach((o, i) => {
      const k = turnOf(a, i, 7, 0.5);
      move(o, 0, Math.sin(k * Math.PI) * 0.42 + smooth(a * 2 - 1) * wave(q, -i / 7) * 0.04, Math.sin(k * Math.PI) * 0.5 + smooth(k) * 0.12);
      turn(o, 0, smooth(k) * TAU, 0);
      o.material = signs3d[k > 0.5 && i % 2 === 0 ? 1 : 0];
    });
    size(under, 1 - 0.75 * Math.sin(clamp(a * 1.4) * Math.PI), 1, 1);
  }],
  sofa: [[-0.75, 2.75, -1.5], [-3.55, 0.95, 0.1], 48, (a, q) => {
    seats.forEach((o, i) => {
      const k = turnOf(a, i, 2, 0.7);
      const s = Math.sin(k * Math.PI * 3) * (1 - k);
      size(o, 1 - s * 0.05, 1 + s * 0.6, 1 - s * 0.05);
    });
    pillows.forEach((o, i) => {
      const k = turnOf(a, i, 3, 0.65);
      const up = Math.sin(k * Math.PI);
      move(o, up * 0.5, up * 0.95 + smooth(a * 2 - 1) * 0.012 * (1 + wave(q, i / 3)), 0);
      turn(o, smooth(k) * TAU, 0, 0);
    });
  }],
  chair: [[0.7, 3.0, 3.6], [2.3, 1.35, -0.35], 38, (a, q) => {
    turn(chair, 0, -(1 - (1 - a) ** 3) * 9.4 + wave(q) * 0.12 * smooth(a), 0);
    move(chair, 0, Math.sin(a * Math.PI) * 0.28, 0);
  }],
  poster: [[-1.6, 4.3, 0.3], [-2.7, 4.3, -3.7], 36, (a, q) => {
    turn(poster, 0, 0, Math.sin(a * Math.PI * 4) * 0.22 * (1 - a) + wave(q) * 0.015 * smooth(a));
    blank.visible = a > 0.22;
    tags.forEach((o, i) => {
      const k = turnOf(clamp(a * 1.4 - 0.3), i, 3, 0.6);
      const e = spring(k);
      o.visible = k > 0;
      o.position.set((i - 1) * 0.46 * (0.7 + 0.3 * e), -0.52 + wave(q, i / 3) * 0.03, 0.05 + 0.36 * e);
      o.rotation.set(0, (1 - k) * 3 + wave(q, i / 3) * 0.18, 0);
      o.scale.setScalar(0.1 + 0.9 * clamp(e));
    });
  }],
  clock: [[1.5, 4.6, -0.75], [0.8, 4.5, -3.75], 38, (a, q) => {
    // Turns the hands are ahead of the time
    hurrying = a < 1 ? smooth(a) : 0;
    size(clock, 1 + Math.sin(clamp(a * 1.2) * Math.PI) * 0.22);
    turn(clock, 0, 0, Math.sin(a * Math.PI * 6) * 0.12 * (1 - a));
  }],
  pc: [[0.05, 1.5, 0.05], [-1.05, 0.78, -2.3], 40, (a, q) => {
    fans.forEach(([ring, blades], i) => {
      blades.rotation.z = -a * a * TAU * 3 - (a === 1 ? q * ((TAU / 7) * 6) : 0);
      const c = new THREE.Color('#28b4ff');
      if (a > 0) c.lerp(new THREE.Color().setHSL((0.55 + a * 1 + (a === 1 ? q : 0) + i * 0.16) % 1, 1, 0.55), smooth(a * 3));
      ring.material.color.copy(c).multiplyScalar(1 + a * 0.35);
      ring.scale.setScalar(1 + 0.12 * smooth(a) * (1 + 0.4 * wave(q, i / 3)));
    });
  }],
};
// Small things give back too little light to be counted
scene.traverse((o) => {
  if (!o.isMesh) return;
  o.geometry.computeBoundingSphere();
  if (o.geometry.boundingSphere.radius < 0.13) o.userData.simple = false;
});
window.clips = Object.keys(ACTS);
let clip = null;
/** From now on `t` runs through a clip (0 to 1 there, 1 to 2 the part that repeats), or the film again. */
window.setClip = (name) => {
  if (clip) act(clip, 0, 0);
  clip = null;
  hurrying = 0;
  alive(0);
  clip = name;
  night = DARK;
};
const act = (name, a, q) => ACTS[name][3](a, q);
for (const name of window.clips) act(name, 0, 0);
night = DARK;

/** Puts the steam at a moment of its rise. */
function steamAt(rise, strength = 1) {
  const u = steam.material.uniforms;
  u.rise.value = rise;
  u.strength.value = strength;
}
/** What goes on in the room by itself. `q` runs from 0 to 1 again and again; at 0 everything stands where it was built. */
const drift = (q, times, shift) => wave(q * times, shift) - wave(0, shift);
const alive = (q) => {
  display3[0].show(q);
  display3[1].show(q);
  display3[2].show(q);
  steamAt((q * 3) % 1);
  leaves.forEach(([, inner, lean], i) => {
    inner.rotation.z = -lean + drift(q, 1, i * 0.05) * 0.055 + drift(q, 3, i * 0.31) * 0.014;
    inner.rotation.x = drift(q, 2, i * 0.17) * 0.02;
  });
  swaying.forEach(([inner, lean, i]) => {
    inner.rotation.z = lean + drift(q, 2, i * 0.06) * 0.06;
    inner.rotation.x = drift(q, 1, i * 0.21) * 0.05;
  });
  wind = wave(q) * 0.008;
  [guard, reader].forEach((g, i) => {
    const { head, eyes, arm } = g.userData;
    head.rotation.set(wave(q * 2) * 0.05, wave(q) * (i ? -0.4 : 0.38), 0.05 + wave(q * 2) * 0.05);
    // Blinks twice, waves for a moment
    const near = Math.min(...[0.31, 0.72].map((at) => Math.abs(q - at - i * 0.09)));
    for (const eye of eyes) eye.scale.y = 0.12 + 0.88 * smooth(near / 0.02);
    arm.rotation.z = arm.userData.up + Math.sin(clamp((q - 0.42 - i * 0.1) / 0.3) * Math.PI) * Math.sin(q * TAU * 9) * 0.28;
  });
  fans.forEach(([ring, blades], i) => {
    blades.rotation.z = -q * TAU * (9 / 7);
    ring.material.color.set('#28b4ff').multiplyScalar(1 + 0.25 * wave(q * 3, 0) * (i % 2 ? -1 : 1));
  });
  const beat = Math.round(q * 72) % 72;
  slots.forEach(([, dots], i) => dots.forEach((o, k) => o.material.color.copy(LEDS[(i + k) % 3]).multiplyScalar(beat && (beat * (3 + i) + k * 5 + i * 7) % 11 < 4 ? 0.15 : 1)));
  bulbs.forEach((b, i) => (b.userData.twinkle = 1 + night * 0.35 * wave(q * (1 + (i % 3)), 0)));
};
let idle = null;
/** From now on the camera stands still at the start of the room's part, and `q` is the moment of what goes on in it. */
window.setIdle = (q) => (idle = q);
const aimAt = (x, y, z, a, b, c, fov, roll) => {
  camera.position.set(x, y, z);
  camera.fov = fov;
  camera.up.set(0, 1, 0);
  camera.lookAt(a, b, c);
  camera.rotateZ(roll);
};
/** The colours and lamps that belong to `night` (0 to 1). */
const dress = () => {
  scene.background.copy(BACK).lerp(NIGHT, night);
  // What shiny things reflect was seen by day, or in the dark room at night
  scene.environmentIntensity = DARK ? lerp(2.4, 0.9, night) : lerp(0.9, 0.22, night);
  for (const [m, day, left] of shining) m.color.setScalar(1).lerp(left, night).multiply(day).multiplyScalar(m.userData.twinkle ?? 1);
  for (const [m, own] of glowing) m.emissive.copy(own).multiplyScalar(night);
  lookOut();
  moonlight.opacity = night;
  steam.material.uniforms.light.value = lerp(1, 0.42, night);
  steam.rotation.y = Math.atan2(camera.position.x - steam.position.x, camera.position.z - steam.position.z);
  stars.visible = night > 0;
  scene.updateMatrixWorld();
  bulbMiddle.getWorldPosition(glow.bulbAt.value[0]);
  glow.bulbShine.value[0].set(1, 0.68, 0.36).multiplyScalar(night * 3.2);
  glow.bulbAt.value[1].set(-3.95, 2.36, -1.75);
  glow.bulbShine.value[1].set(1, 0.6, 0.28).multiplyScalar(night * 2.9);
  glow.bulbThrough.value = [0, 0.22];
  glow.hazeAt.value.set(0.2, 3.0, -1.9);
  glow.hazeShine.value.set(0.3, 0.62, 1.2).multiplyScalar(night * 0.55);
  glow.sunShine.value.set(1, 0.87, 0.7).multiplyScalar(lerp(2.7, 0, night)).add(V(0.35, 0.55, 1).multiplyScalar(night * 0.1));
  glow.skyShine.value.set(0.7, 0.85, 1).multiplyScalar(lerp(0.4, 0.115, night));
  // Where it is dark, under the desk by day and far from the lamps at night, the eye gets used to it on the way
  glow.exposure.value = lerp(0.98, 1.85, night) * (1 + ((DARK ? { server: 1, chair: 0.8, plant: 0.7, robot: 0.25 } : { pc: 0.9 })[clip] ?? 0) * close);
};
let alone = null;
const place = (t) => {
  if (alone) {
    camera.position.copy(alone);
    camera.fov = 6.3;
    camera.lookAt(1.2, 2.31, 2.2);
    return;
  }
  if (clip) {
    const [eye, target, lens] = ACTS[clip];
    const e = (close = seg(t, 0, 26 / 36));
    const rest = shot(STOP);
    const goal = [...eye, ...target, TALL ? lens * ({ sign: 1.75, books: 1.6, monitor: 1.5, window: 1.5, keyboard: 1.5 }[clip] ?? 1.32) : lens, 0];
    aimAt(...rest.map((v, i) => lerp(v, goal[i], e)));
    // The thing moves aside, the card needs the room
    camera.setViewOffset(W, H, TALL ? 0 : W * 0.17 * e, TALL ? H * 0.19 * e : 0, W, H);
    act(clip, clamp((t - 0.25) / 0.75), t > 1 ? t - 1 : (((t - 1) * 0.7) % 1) + 1);
    if (t === 1) act(clip, 1, 0);
  } else {
    camera.clearViewOffset();
    aimAt(...shot(t));
    alive(idle ?? (((t - STOP) * 6) % 1 + 1) % 1);
  }
  dress();

  const u = screen.uniforms;
  u.slide.value = clip ? 0 : seg(t, 0.53, 0.66);
  const out = clip ? 0 : clamp((t - 0.85) / 0.15);
  u.off.value = out > 0 ? 1 : 0;
  for (const o of bits) {
    const d = o.userData;
    o.visible = out > 0;
    if (!out) continue;
    // From the middle outwards
    const start = Math.hypot(d.x, d.y) * 0.16 + d.out * 0.12;
    const k = clamp((out - start) / (0.95 - start)) ** 1.7;
    o.position.set(SX + d.x * (1 + k * 1.5) + Math.cos(d.side) * k * 0.5, SY + d.y * (1 + k * 1.5) + Math.sin(d.side) * k * 0.5, SZ + 0.004 + k * 3.4);
    o.rotation.set(d.spin.x * k * 9, d.spin.y * k * 9, d.spin.z * k * 7);
  }
};
const sun = V(7.2, 3.5, 3.2);
let bakedFor = '';
let bothKept = false;
let wholeOnce = false;
/** The film stands still, so once is enough. In a clip things move, and so do their shadows. */
const light = (t) => {
  if (clip === 'lamp' && !bothKept) {
    // The lamp turns day into night: the light that comes back is worked out for both, and mixed
    bothKept = true;
    const now = night;
    for (const n of [0, 1]) {
      night = n;
      dress();
      bake({ sun, middle: V(0, 2, 0), span: 7.2, whole: true, keep: n });
    }
    night = now;
    dress();
  } else if (clip !== 'lamp' && bothKept) keepBounce(DARK);

  // Nothing but the camera moves in the first quarter. After that every second frame gets new light
  const step = Math.round(t * 36);
  const key = !clip || t < 0.25 ? 'still' : `${clip} ${t === 1 ? 'end' : t > 1 ? 100 + ((Math.round((t - 1) * 24) + 1) >> 1) : step >> 1}`;
  if (clip === 'lamp') keepBounce(night);
  if (key === bakedFor) return;
  bakedFor = key;
  // The light that comes back is the same every time everything is in its place
  bake({ sun, middle: V(0, 2, 0), span: 7.2, whole: key === 'still' && !wholeOnce, anew: key === 'still' });
  wholeOnce ||= key === 'still';
};

/* ---------- The robot that leads the way. In a clip he comes along and stays in the corner ---------- */
const beside = (depth, x, y) => {
  const high = 2 * depth * Math.tan((camera.fov * Math.PI) / 360);
  return [V(x * high * (TALL ? 1 : 1.78), y * high, -depth).applyMatrix4(camera.matrixWorld), high];
};
const lead = (t, set) => {
  set(t);
  if (clip) {
    const e = seg(t, 0.02, 0.6);
    const q = t > 1 ? t - 1 : 0;
    // The view is shifted aside, so his corner is too
    const [corner, high] = beside(1.6, TALL ? -0.17 : -0.2, TALL ? -0.13 - 0.19 : -0.31 + wave(q) * 0.012);
    const at = HOME.clone().lerp(corner, e);
    return [at.x, at.y, at.z, lerp(1.6, high * (TALL ? 0.15 : 0.2), e), Math.sin(t * 5) * 0.12 * (t > 1 ? 0 : 1) + (t > 1 ? wave(q) * 0.08 + Math.sin(5) * 0.12 : 0)];
  }
  if (t > 0.69) return null;
  const sway = t * 30;
  const go = seg(t, STOP + 0.005, 0.28);
  const [flying, high] = beside(lerp(5.4, 3.2, seg(t, 0.2, 0.5)), -(TALL ? 0.1 : 0.235) + Math.sin(sway * 0.7) * 0.05, -0.27 + Math.cos(sway) * 0.022);
  const at = HOME.clone().lerp(flying, go);
  const dive = seg(t, 0.56, 0.69);
  // Into the logo on the hoodie of the portrait
  at.lerp(V(SX + 0.069, SY - 0.474, SZ), dive);
  return [at.x, at.y, at.z, lerp(lerp(1.6, high * 0.24, go), 0.02, dive), Math.sin(sway + 0.9) * 0.22 * go + dive * 1.2];
};
film({ place, lead, light });
/** Where the player draws the hands: the middle of the clock, the way to 3 and to 12 o'clock, and how many turns the hands are ahead. */
const looking = new THREE.Raycaster();
/** Whether some of the view from the window can be in the picture. */
window.showsWindow = (t) => {
  window.robotAt(t);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) {
      const p = windowBox.localToWorld(V((i / 8 - 0.5) * 2.1, (j / 8 - 0.5) * 1.9, 0.02));
      if (p.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.05) continue;
      p.project(camera);
      if (Math.abs(p.x) < 1.03 && Math.abs(p.y) < 1.03) return true;
    }
  return false;
};
window.clockAt = (t) => {
  window.robotAt(t);
  const spot = (x, y) => clock.localToWorld(V(x, y, 0.03));
  const middle = spot(0, 0);
  if (middle.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.3) return null;
  const at = (p) => (p.project(camera), [(p.x * SAVE[0]) / 2, (-p.y * SAVE[1]) / 2]);
  const [x, y] = at(middle.clone());
  if (Math.abs(x) > SAVE[0] * 0.62 || Math.abs(y) > SAVE[1] * 0.72) return null;
  const way = middle.clone().sub(camera.position);
  looking.set(camera.position, way.clone().normalize());
  looking.far = way.length() - 0.06;
  const before = [];
  scene.traverseVisible((o) => o.isMesh && !o.material.transparent && before.push(o));
  if (looking.intersectObjects(before, false).length) return null;
  const [a, b] = [at(spot(0.395, 0)), at(spot(0, 0.395))];
  return [x, y, a[0] - x, a[1] - y, b[0] - x, b[1] - y].map((v) => +v.toFixed(2)).concat(+hurrying.toFixed(4));
};
/** The robot alone, in the light of the room, on a ground of the given brightness. */
let leader;
window.sprite = async (ground) => {
  if (!leader) {
    const eye = V(...shot(STOP).slice(0, 3));
    leader = robotOf('leader', 1.2, 2.35, 2.2, 1.7, 0);
    leader.rotation.y = Math.atan2(eye.x - 1.2, eye.z - 2.2) - 0.16;
    leader.userData.arm.rotation.z = 1.75;
    await window.picture(STOP);
    for (const o of scene.children) o.visible = o === leader;
    alone = eye;
  }
  scene.background = new THREE.Color().setScalar(ground);
  return window.picture(STOP);
};
window.spots = () => outlines(STOP);
window.ready = { scene: 'room', size: SAVE, clips: window.clips.length };
