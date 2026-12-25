// The developer's room. The film: the whole room, then past the sofa and the shelves to the desk and
// into the screen. The clips: the camera flies to one thing and it comes to life (ACTS below).
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { SAVE, TALL, V, W, H, bake, box, camera, clamp, cutout, cylinder, film, glow, image, lerp, lit, mat, outlines, paint, path, put, rnd, scene, seg, texture } from '/studio.js';

/** Moment of the film at which it stands still and things can be clicked. Known to Hero.tsx and render.mjs. */
const STOP = 0.15;
const TAU = Math.PI * 2;
const BACK = new THREE.Color('#8fd0ff');
const NIGHT = new THREE.Color('#0a1730');
/** The film for the dark theme: the same room at night. */
const DARK = new URLSearchParams(location.search).get('night') === '1' ? 1 : 0;
scene.background = BACK.clone();
const [face, ...robots] = await Promise.all(['/photo.png', '/robot-1.png', '/robot-2.png', '/robot-3.png', '/robot-4.png'].map(image));
const poses = robots.map(texture);
const code = (await (await fetch('/code.txt')).text()).split('\n');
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
const COLOURS = ['#ff7ab8', '#5cc8ff', '#ffd27a', '#8df0c4', '#dbe9ff'];
const editor = (w, h, from, size) =>
  paint(w, h, (x) => {
    x.fillStyle = '#0d1830';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#142443';
    x.fillRect(0, 0, w * 0.15, h);
    x.font = `600 ${size}px Consolas, monospace`;
    x.textBaseline = 'top';
    for (let i = 0; i * size * 1.45 < h; i++) {
      const top = i * size * 1.45 + size * 0.5;
      x.fillStyle = '#4b6594';
      x.fillText(String(from + i).padStart(3), w * 0.155, top);
      let left = w * 0.225;
      for (const part of (code[(from + i) % code.length] || '').split(/(\s+|[(){}[\],;.])/)) {
        x.fillStyle = /^(const|let|return|if|for|function|else|case|of|new)$/.test(part) ? COLOURS[0] : /^['"`]/.test(part) ? COLOURS[2] : /^\d/.test(part) ? COLOURS[3] : /^[A-Z]/.test(part) ? COLOURS[1] : COLOURS[4];
        x.fillText(part, left, top);
        left += x.measureText(part).width;
      }
      x.fillStyle = i % 9 === 3 ? '#028bef' : '#34507f';
      x.fillRect(w * 0.02, top + size * 0.25, w * (0.05 + ((i * 7) % 5) * 0.012), size * 0.45);
    }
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
const wood = mat('#e2a76a', { roughness: 0.6 });
const white = mat('#ffffff', { roughness: 0.4, clearcoat: 0.4 });
const black = mat('#15181f', { roughness: 0.35, clearcoat: 0.5 });
const blue = mat('#028bef', { roughness: 0.4, clearcoat: 0.6 });
const cloth = mat('#0b86e6', { roughness: 0.85 });
const pale = mat('#dff1ff', { roughness: 0.85 });
const yellow = mat('#ffc53d', { roughness: 0.45, clearcoat: 0.7 });
const red = mat('#ff6b57', { roughness: 0.25, clearcoat: 1 });
const green = mat('#35c48d', { roughness: 0.5 });
const steel = mat('#dfe6ee', { metalness: 0.5, roughness: 0.3 });
const leaf = [mat('#2fb36f', { roughness: 0.6 }), mat('#5fd38d', { roughness: 0.6 })];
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
const signs3d = [lantern('#ffffff', '#6cc4ff', 0.62, { roughness: 0.4, clearcoat: 0.4 }), lantern('#ffc53d', '#ffae1f', 0.6, { roughness: 0.45, clearcoat: 0.7 })];
const dimmed = (o) => {
  shining.push([o.material, o.material.color.clone(), new THREE.Color(0.34, 0.36, 0.44)]);
  return o;
};
const letter3d = (text, size, material, parent, x, y, z, deep = 0.22) => {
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
box(9, 0.35, 8, mat('#f3d3a6'), 0, -0.18, 0, 0.08);
const planks = ['#e9b984', '#edc28f', '#e4b17a'].map((c) => mat(c, { roughness: 0.5 }));
for (let i = 0; i < 9; i++) {
  const cut = -1.6 + ((i * 2.7) % 4.2);
  box(0.985, 0.05, 3.95 + cut - 0.01, planks[i % 3], -4 + i, 0.015, (cut - 3.95) / 2, 0.02);
  box(0.985, 0.05, 3.95 - cut - 0.01, planks[(i + 1) % 3], -4 + i, 0.015, (cut + 3.95) / 2, 0.02);
}
box(9, 6, 0.3, mat('#4db3fa', { roughness: 0.9 }), 0, 2.85, -4, 0.08);
box(0.3, 6, 8, mat('#6fc3ff', { roughness: 0.9 }), -4.5, 2.85, 0, 0.08);
box(8.7, 0.28, 0.08, white, 0, 0.2, -3.82, 0.03);
box(0.08, 0.28, 7.7, white, -4.32, 0.2, 0, 0.03);
// Panels on the lower half of the walls
const panel = mat('#8bd0ff', { roughness: 0.8 });
box(0.06, 0.09, 7.7, white, -4.31, 1.62, 0, 0.02);
for (let i = 0; i < 11; i++) box(0.05, 1.1, 0.56, panel, -4.32, 0.98, -3.5 + i * 0.7, 0.03);
const panelBack = mat('#66bdfb', { roughness: 0.8 });
box(8.5, 0.09, 0.06, white, 0.05, 1.62, -3.81, 0.02);
for (let i = 0; i < 12; i++) box(0.56, 1.1, 0.05, panelBack, -3.8 + i * 0.7, 0.98, -3.82, 0.03);
[[2.15, '#ffffff', 0.06], [1.95, '#028bef', 0.063], [1.62, '#ffffff', 0.066], [1.5, '#ffc53d', 0.069], [1.42, '#ffffff', 0.072], [0.8, '#028bef', 0.075], [0.55, '#ffffff', 0.078]].forEach(([r, c, h]) => put(new THREE.CylinderGeometry(r, r, h, 80), mat(c, { roughness: 1 }), 0.6, 0.04 + h / 2, 0.6));

/* ---------- Desk ---------- */
box(5, 0.16, 1.9, wood, 0.4, 1.75, -2.6, 0.07);
for (const x of [-1.9, 2.7]) for (const z of [-3.35, -1.85]) box(0.14, 1.7, 0.14, white, x, 0.87, z, 0.05);
box(1.15, 1.45, 1.6, white, 2.15, 0.95, -2.6, 0.07);
[blue, white, yellow].forEach((m, i) => {
  box(1, 0.4, 0.06, m, 2.15, 0.42 + i * 0.47, -1.78, 0.05);
  box(0.3, 0.05, 0.08, black, 2.15, 0.45 + i * 0.47, -1.73, 0.02);
});
box(3.1, 0.02, 0.82, mat('#16243d', { roughness: 0.9 }), 0.35, 1.84, -2.03, 0.01);

// The main screen shows code until the portrait slides over it
const [SW, SH] = [2.72, 1.55];
const [SX, SY, SZ] = [0.25, 3.0, -2.98];
const monitor = thing('monitor', SX, SY, SZ);
box(2.9, 1.72, 0.13, black, 0, 0, -0.07, 0.08, monitor);
const screen = new THREE.ShaderMaterial({
  uniforms: { code: { value: editor(1700, 2400, 150, 32) }, face: { value: portrait }, slide: { value: 0 }, roll: { value: 0 }, off: { value: 0 }, dark: { value: 1 } },
  vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D code; uniform sampler2D face; uniform float slide; uniform float roll; uniform float off; uniform float dark;
    void main() {
      vec3 c = texture2D(code, vec2(v.x, mix(.597, 1., v.y) - roll)).rgb * dark;
      if (slide > 0. && v.y < slide) c = texture2D(face, vec2(v.x, v.y + 1. - slide)).rgb;
      if (slide > 0. && slide < 1.) c = mix(c, vec3(1.), smoothstep(.012, .004, abs(v.y - slide)));
      gl_FragColor = vec4(mix(c, vec3(.0009, .0015, .0033), off), 1.);
    }`,
});
const display = put(new THREE.PlaneGeometry(SW, SH), screen, 0, 0, 0, monitor);
display.userData.noShadow = true;
box(0.22, 0.6, 0.16, black, 0, -1.02, -0.12, 0.04, monitor);
box(1, 0.06, 0.55, black, 0, -1.14, -0.07, 0.03, monitor);
// Six little screens that come out of it
const page = (ground, ink, accent, kind) =>
  paint(720, 460, (x, w, h) => {
    const bar = (a, b, c, d, colour, r = 12) => {
      x.fillStyle = colour;
      x.beginPath();
      x.roundRect(a, b, c, d, r);
      x.fill();
    };
    x.fillStyle = ground;
    x.fillRect(0, 0, w, h);
    ['#ff5f57', '#ffbd2e', '#28c840'].forEach((c, i) => bar(24 + i * 30, 20, 18, 18, c, 9));
    bar(130, 18, w - 160, 22, `${ink}22`, 11);
    if (kind === 0) for (let i = 0; i < 6; i++) bar(28 + (i % 3) * 226, 66 + Math.floor(i / 3) * 192, 212, 176, i % 2 ? accent : `${ink}2a`, 18);
    if (kind === 1) for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - (i % 2); k++) bar(28 + i * 226, 66 + k * 92, 212, 78, k === i ? accent : `${ink}26`, 14);
    if (kind === 2) {
      for (let i = 0; i < 9; i++) bar(40 + i * 72, 420 - (90 + ((i * 97) % 210)), 48, 90 + ((i * 97) % 210), i === 5 ? accent : `${ink}38`, 10);
      bar(28, 62, 260, 34, ink);
    }
    if (kind === 3) {
      bar(28, 70, 300, 360, accent, 22);
      for (let i = 0; i < 6; i++) bar(360, 80 + i * 56, 320 - ((i * 61) % 150), 28, i ? `${ink}40` : ink);
    }
    if (kind === 4) {
      x.strokeStyle = accent;
      x.lineWidth = 7;
      const dots = [[120, 130], [330, 90], [560, 150], [200, 300], [420, 260], [620, 350], [330, 400]];
      for (const a of dots) for (const b of dots) if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 260) (x.beginPath(), x.moveTo(...a), x.lineTo(...b), x.stroke());
      for (const [a, b] of dots) bar(a - 26, b - 26, 52, 52, ink, 26);
    }
    if (kind === 5) for (let i = 0; i < 4; i++) bar(i % 2 ? 250 : 28, 70 + i * 92, 440, 70, i % 2 ? accent : `${ink}26`, 26);
  });
const PAGES = [['#ffd9c7', '#38130a', '#e8481c'], ['#cde8fd', '#04253f', '#028bef'], ['#ffffff', '#0b0d12', '#028bef'], ['#c4f1e4', '#04291f', '#057a5b'], ['#ffe9a3', '#2c2100', '#8a6500'], ['#10203f', '#ffffff', '#3aa9fb']];
const pages = PAGES.map((p, i) => {
  const g = group(monitor, 0, 0, 0);
  box(0.86, 0.57, 0.035, white, 0, 0, 0, 0.03, g);
  lit(page(...p, i), 0.81, 0.518, 0, 0, 0.019, g);
  g.visible = false;
  return g;
});

const second = new THREE.Group();
second.position.set(-1.62, 2.72, -2.8);
second.rotation.y = 0.5;
second.userData.thing = 'monitor';
scene.add(second);
box(1.05, 1.75, 0.1, black, 0, 0.18, 0, 0.06, second);
lit(editor(700, 1200, 210, 27), 0.95, 1.63, 0, 0.18, 0.055, second);
box(0.16, 0.5, 0.12, black, 0, -0.72, -0.02, 0.03, second);
box(0.6, 0.05, 0.4, black, 0, -0.86, 0.02, 0.02, second);
['#ffe27a', '#ff9fc6', '#9be8c4'].forEach((c, i) => (box(0.15, 0.15, 0.008, mat(c, { roughness: 0.9 }), 0.35, 0.92 - i * 0.2, 0.062, 0.003, second).rotation.z = [0.08, -0.1, 0.05][i]));

/* ---------- Keyboard and mouse ---------- */
const keyboard = thing('keyboard', 0.2, 1.89, -2.05);
box(1.75, 0.09, 0.58, white, 0, 0, 0, 0.04, keyboard);
const caps = [mat('#f4f7fb'), blue, yellow];
const keys = [];
for (let r = 0; r < 4; r++)
  for (let k = 0; k < 14; k++) {
    if (r === 3 && k > 3 && k < 10) continue;
    const chance = rnd();
    keys.push([box(0.095, 0.06, 0.1, caps[chance < 0.12 ? 1 : chance < 0.18 ? 2 : 0], -0.77 + k * 0.118, 0.07, -0.19 + r * 0.125, 0.02, keyboard), k, r]);
  }
keys.push([box(0.68, 0.06, 0.1, caps[0], -0.0, 0.07, 0.185, 0.02, keyboard), 6.5, 3]);
const mouse = group(keyboard, 1.18, 0, 0);
box(0.2, 0.09, 0.3, white, 0, 0, 0, 0.045, mouse);
box(0.02, 0.03, 0.07, blue, 0, 0.04, -0.08, 0.01, mouse);

/* ---------- Mug ---------- */
const mug = thing('mug', -1.05, 1.835, -2.0);
cylinder(0.15, 0.13, 0.34, red, 0, 0.17, 0, mug);
put(new THREE.TorusGeometry(0.15, 0.014, 12, 40), red, 0, 0.34, 0, mug).rotation.x = Math.PI / 2;
put(new THREE.TorusGeometry(0.1, 0.028, 14, 36), red, -0.17, 0.17, 0, mug);
cylinder(0.137, 0.137, 0.01, mat('#4a2412', { roughness: 0.2 }), 0, 0.337, 0, mug);
box(0.12, 0.12, 0.01, white, 0.0, 0.17, 0.142, 0.03, mug);
cylinder(0.23, 0.23, 0.02, mat('#f0d9b4', { roughness: 0.9 }), -1.05, 1.86, -2.0);
const steam = Array.from({ length: 16 }, () => cloud(scene, 0.34));

/* ---------- On and around the desk ---------- */
const notebook = new THREE.Group();
notebook.position.set(-1.62, 1.85, -2.02);
notebook.rotation.y = 0.35;
scene.add(notebook);
box(0.42, 0.05, 0.56, mat('#10203f'), 0, 0, 0, 0.015, notebook);
box(0.39, 0.03, 0.53, white, 0.008, 0.025, 0, 0.01, notebook);
box(0.42, 0.012, 0.56, yellow, 0, 0.046, 0, 0.005, notebook);
const pen = cylinder(0.014, 0.014, 0.42, blue, 0.05, 0.068, 0, notebook);
pen.rotation.set(Math.PI / 2, 0, 0.5);
const phone = box(0.2, 0.025, 0.4, black, 1.78, 1.85, -1.95, 0.02);
phone.rotation.y = -0.2;
// Headphones on their stand
const phones = new THREE.Group();
phones.position.set(2.08, 1.83, -2.35);
phones.rotation.y = -0.5;
scene.add(phones);
cylinder(0.13, 0.14, 0.03, black, 0, 0.015, 0, phones);
cylinder(0.02, 0.02, 0.5, black, 0, 0.25, 0, phones);
put(new THREE.TorusGeometry(0.19, 0.028, 14, 40, Math.PI), white, 0, 0.36, 0, phones);
for (const x of [-0.19, 0.19]) {
  const cup = cylinder(0.1, 0.1, 0.08, blue, x, 0.31, 0, phones);
  cup.rotation.z = Math.PI / 2;
  cylinder(0.075, 0.09, 0.05, black, x * 0.75, 0.31, 0, phones).rotation.z = (Math.PI / 2) * Math.sign(x);
}
// Bin with paper balls, bag, slippers, ball
put(new THREE.CylinderGeometry(0.3, 0.23, 0.6, 36, 1, true), mat('#ffffff', { side: THREE.DoubleSide, roughness: 0.5 }), 3.45, 0.35, -2.3);
cylinder(0.24, 0.24, 0.03, white, 3.45, 0.07, -2.3);
for (let i = 0; i < 6; i++) put(new THREE.IcosahedronGeometry(0.11, 0), mat('#ffffff', { roughness: 1, flatShading: true }), i < 4 ? 3.45 + Math.cos(i * 2.2) * 0.11 : 2.95 + (i - 4) * 0.33, i < 4 ? 0.56 + i * 0.04 : 0.12, i < 4 ? -2.3 + Math.sin(i * 2.2) * 0.11 : -1.3 - (i - 4) * 0.25).rotation.set(i, i * 2, 0);
const bag = new THREE.Group();
bag.position.set(-2.75, 0.05, -3.25);
bag.rotation.y = 0.35;
scene.add(bag);
const canvas = mat('#ffb52e', { roughness: 0.9 });
box(0.82, 1.02, 0.42, canvas, 0, 0.52, 0, 0.17, bag);
box(0.6, 0.44, 0.16, canvas, 0, 0.34, 0.24, 0.08, bag);
box(0.62, 0.035, 0.17, black, 0, 0.5, 0.245, 0.01, bag);
box(0.84, 0.04, 0.44, black, 0, 0.8, 0, 0.015, bag);
put(new THREE.TorusGeometry(0.11, 0.022, 10, 24, Math.PI), black, 0, 1.02, 0, bag);
for (const x of [-2.72, -2.44]) {
  const shoe = box(0.21, 0.07, 0.46, white, x, 0.08, 1.85, 0.03);
  shoe.rotation.y = -0.15;
  const top = put(new THREE.SphereGeometry(0.115, 24, 14, 0, TAU, 0, Math.PI / 2), blue, x + 0.015, 0.1, 1.75);
  top.scale.set(0.95, 0.8, 1.05);
}
const ballMap = paint(512, 256, (x, w, h) => {
  x.fillStyle = '#ff8a3c';
  x.fillRect(0, 0, w, h);
  x.strokeStyle = '#2a1208';
  x.lineWidth = 7;
  for (const a of [0, 128, 256, 384, 512]) (x.beginPath(), x.moveTo(a, 0), x.lineTo(a, h), x.stroke());
  (x.beginPath(), x.moveTo(0, h / 2), x.lineTo(w, h / 2), x.stroke());
});
put(new THREE.SphereGeometry(0.34, 40, 28), mat('#ffffff', { map: ballMap, roughness: 0.7 }), 2.35, 0.38, 2.75).rotation.set(0.5, 0.4, 0.3);

/* ---------- Computer case with fans ---------- */
const pc = thing('pc', -1.12, 0.06, -2.7, 0.12);
box(0.62, 1.28, 1.25, black, 0, 0.66, 0, 0.06, pc);
box(0.5, 1.16, 0.03, mat('#0b1020', { roughness: 0.2, clearcoat: 1 }), 0, 0.66, 0.625, 0.03, pc);
const fans = [1.03, 0.66, 0.29].map((y) => {
  const ring = put(new THREE.TorusGeometry(0.155, 0.02, 12, 48), new THREE.MeshBasicMaterial({ color: '#28b4ff' }), 0, y, 0.65, pc);
  ring.userData.noShadow = true;
  const blades = group(pc, 0, y, 0.645);
  for (let i = 0; i < 7; i++) {
    const b = box(0.06, 0.12, 0.012, steel, Math.cos((i / 7) * TAU) * 0.075, Math.sin((i / 7) * TAU) * 0.075, 0, 0.005, blades);
    b.rotation.z = (i / 7) * TAU - 1.1;
  }
  cylinder(0.035, 0.035, 0.03, white, 0, 0, 0, blades).rotation.x = Math.PI / 2;
  return [ring, blades];
});

/* ---------- Chair ---------- */
const chair = thing('chair', 2.3, 0, -0.35, -0.75);
box(1.15, 0.2, 1.1, blue, 0, 1.12, 0, 0.1, chair);
box(1.1, 1.35, 0.18, blue, 0, 1.98, 0.52, 0.1, chair);
box(0.7, 0.3, 0.12, white, 0, 2.52, 0.43, 0.06, chair);
box(0.12, 0.5, 0.1, black, 0, 1.2, 0.6, 0.03, chair);
for (const x of [-0.62, 0.62]) {
  box(0.12, 0.07, 0.6, black, x, 1.5, -0.02, 0.03, chair);
  box(0.07, 0.4, 0.09, black, x, 1.3, 0.05, 0.02, chair);
}
const foot = new THREE.Group();
foot.position.copy(chair.position);
foot.rotation.y = -0.75;
foot.userData.thing = 'chair';
scene.add(foot);
cylinder(0.07, 0.07, 0.75, black, 0, 0.68, 0, foot);
for (let i = 0; i < 5; i++) {
  const a = i * 1.2566;
  box(0.62, 0.08, 0.1, black, Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3, 0.03, foot).rotation.y = -a;
  put(new THREE.SphereGeometry(0.09, 20, 14), black, Math.cos(a) * 0.6, 0.18, Math.sin(a) * 0.6, foot);
}

/* ---------- Shelves and books ---------- */
const covers = ['#ff6b57', '#ffc53d', '#ffffff', '#028bef', '#10203f', '#35c48d'].map((c) => mat(c));
const books = [];
for (const [y, n] of [[4.3, 9], [3.2, 7]]) {
  box(0.75, 0.09, 2.7, wood, -3.95, y, -1.6, 0.03);
  for (const z of [-2.7, -0.5]) box(0.5, 0.16, 0.05, white, -4.05, y - 0.11, z, 0.02);
  let z = -2.8;
  for (let i = 0; i < n; i++) {
    const thick = 0.1 + rnd() * 0.12;
    const h = 0.5 + rnd() * 0.32;
    const b = thing('books', -3.95, y + 0.05, z + thick / 2);
    const cover = covers[Math.floor(rnd() * 6)];
    box(0.5, h, thick, cover, 0, h / 2, 0, 0.02, b);
    box(0.012, h * 0.1, thick * 0.92, cover === covers[2] ? blue : white, 0.247, h * 0.78, 0, 0.004, b);
    box(0.012, h * 0.04, thick * 0.92, cover === covers[1] ? black : yellow, 0.247, h * 0.2, 0, 0.004, b);
    books.push(b);
    z += thick + 0.012;
  }
}
// The book that opens
const tome = thing('books', -3.95, 3.25, -1.34);
const TH = 0.78;
const half = [-1, 1].map((side) => {
  const g = group(tome, 0, TH / 2, 0);
  box(0.56, TH, 0.03, blue, side * 0.28, 0, -0.04, 0.012, g);
  box(0.51, TH * 0.93, 0.05, white, side * 0.265, 0, 0, 0.01, g);
  return g;
});
const print = paint(512, 720, (x, w, h) => {
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#028bef';
  x.fillRect(50, 60, 300, 44);
  x.fillStyle = '#b9c4d3';
  for (let i = 0; i < 13; i++) x.fillRect(50, 150 + i * 40, 410 - ((i * 73) % 150), 16);
});
half.forEach((g, i) => put(new THREE.PlaneGeometry(0.49, TH * 0.9), mat('#ffffff', { map: print, roughness: 0.9 }), i ? 0.265 : -0.265, 0, 0.0265, g));
const sheets = [0, 1, 2].map(() => {
  const g = group(tome, 0, TH / 2, 0.03);
  put(new THREE.PlaneGeometry(0.49, TH * 0.9), mat('#ffffff', { map: print, roughness: 0.9, side: THREE.DoubleSide }), 0.25, 0, 0, g);
  g.visible = false;
  return g;
});
// Beside them
cylinder(0.16, 0.12, 0.3, yellow, -3.95, 3.4, -0.55);
for (let i = 0; i < 12; i++) {
  const l = put(new THREE.SphereGeometry(0.13, 14, 10), leaf[i % 2], -3.95 + Math.cos(i * 2.4) * 0.1, 3.66 + i * 0.012, -0.55 + Math.sin(i * 2.4) * 0.1);
  l.scale.set(0.4, 1.2, 0.2);
  l.rotation.set(Math.sin(i * 2.4) * 0.8, -i * 2.4, Math.cos(i * 2.4) * 0.8);
}
for (let i = 0; i < 4; i++) box(0.62, 0.13, 0.46, covers[[0, 2, 5, 1][i]], 3.5, 0.12 + i * 0.135, 2.55, 0.02).rotation.y = [0.1, -0.15, 0.2, -0.05][i];

/* ---------- On the walls ---------- */
const poster = thing('poster', -2.7, 4.87, -3.8);
box(1.5, 1.05, 0.08, white, 0, -0.52, -0.02, 0.04, poster);
dimmed(lit(sign('</>', '#ffffff', 1120, 760, 380), 1.36, 0.92, 0, -0.52, 0.025, poster));
const blank = dimmed(lit(sign('', '#ffffff', 64, 64, 10), 1.36, 0.92, 0, -0.52, 0.028, poster));
blank.visible = false;
const tags = [['<', black], ['/', blue], ['>', black]].map(([c, m], i) => {
  const o = letter3d(c, 0.62, m, poster, (i - 1) * 0.42, -0.52, 0);
  o.visible = false;
  return o;
});
box(1.0, 1.3, 0.07, white, -1.0, 4.35, -3.82, 0.03);
dimmed(lit(sign('AI', '#ffc53d', 600, 800, 300), 0.88, 1.17, -1.0, 4.35, -3.78));
const clock = thing('clock', 0.75, 4.55, -3.8);
const dial = cylinder(0.42, 0.42, 0.09, white, 0, 0, 0, clock);
dial.rotation.x = Math.PI / 2;
put(new THREE.TorusGeometry(0.42, 0.035, 14, 64), black, 0, 0, 0.03, clock);
for (let i = 0; i < 12; i++) box(i % 3 ? 0.015 : 0.03, 0.06, 0.01, black, Math.sin((i / 12) * TAU) * 0.34, Math.cos((i / 12) * TAU) * 0.34, 0.05, 0.004, clock).rotation.z = (-i / 12) * TAU;
const hands = [[0.036, 0.2, black, 0.058], [0.026, 0.29, black, 0.068], [0.012, 0.32, red, 0.078]].map(([w, h, m, z]) => {
  const g = group(clock, 0, 0, z);
  box(w, h, 0.01, m, 0, h / 2 - 0.03, 0, 0.004, g);
  return g;
});
cylinder(0.03, 0.03, 0.05, red, 0, 0, 0.07, clock).rotation.x = Math.PI / 2;

const wire = new THREE.CatmullRomCurve3([V(-4.2, 5.62, -3.7), V(-2.4, 5.24, -3.7), V(-0.6, 5.48, -3.7), V(1.2, 5.24, -3.7), V(4.2, 5.62, -3.7)]);
put(new THREE.TubeGeometry(wire, 90, 0.018, 6), black);
const bulbs = [];
for (let i = 1; i < 19; i++) {
  const p = wire.getPointAt(i / 19);
  const m = shine(['#ffe39a', '#ffffff', '#9fdcff'][i % 3], 1.6);
  put(new THREE.SphereGeometry(0.075, 18, 14), m, p.x, p.y - 0.09, p.z).userData.noShadow = true;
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
const under = box(3.3, 0.06, 0.05, signs3d[1], 0, -0.36, 0.05, 0.02, name);

/* ---------- Window ---------- */
const windowBox = thing('window', 3.05, 4.1, -3.8);
box(2.3, 2.1, 0.12, white, 0, 0, -0.04, 0.05, windowBox);
const sky = lit(
  paint(1100, 1000, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#59b8ff');
    g.addColorStop(1, '#e8f7ff');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }),
  2.05, 1.85, 0, 0, 0.025, windowBox
);
shining.push([sky.material, sky.material.color.clone(), new THREE.Color(0.02, 0.035, 0.1)]);
const cloudWhite = shine('#ffffff', [0.07, 0.11, 0.24]);
const clouds = [[-0.45, -0.35, 1], [0.55, 0.35, 0.62], [0.35, -0.6, 0.5]].map(([x, y, s], i) => {
  const g = group(windowBox, x, y, 0.03 + i * 0.002);
  for (const [a, b, r] of [[-0.22, -0.02, 0.17], [0.02, 0.06, 0.23], [0.26, -0.03, 0.16], [0.02, -0.07, 0.17]]) put(new THREE.CircleGeometry(r * s, 40), cloudWhite, a * s, b * s, 0, g).userData.noShadow = true;
  return g;
});
// The moon and the stars, at night only
const dusk = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0, depthWrite: false });
const stars = group(windowBox, 0, 0, 0.0275);
put(new THREE.CircleGeometry(0.19, 48), dusk, 0.52, 0.52, 0, stars);
for (let i = 0; i < 46; i++) {
  const [x, y] = [12.9898, 78.233].map((k) => (((Math.sin((i + 1) * k) * 43758.5453) % 1) + 1) % 1).map((v, axis) => (axis ? v * 1.75 - 0.87 : v * 1.95 - 0.97));
  if (Math.hypot(x - 0.52, y - 0.52) > 0.27) put(new THREE.CircleGeometry(0.007 + ((i * 7) % 5) * 0.0025, 10), dusk, x, y, 0, stars);
}
stars.traverse((o) => (o.userData.noShadow = true));
const sashes = [-1, 1].map((side) => {
  const g = group(windowBox, side * 1.03, 0, 0.055);
  for (const y of [-0.9, 0.9, 0]) box(1.0, y ? 0.09 : 0.06, 0.06, white, -side * 0.51, y, 0, 0.02, g);
  for (const x of [0.04, 0.98]) box(0.08, 1.85, 0.06, white, -side * x, 0, 0, 0.02, g);
  return g;
});
box(2.6, 0.1, 0.34, white, 0, -1.08, 0.1, 0.03, windowBox);
cylinder(0.03, 0.03, 3.1, black, 0, 1.2, 0.2, windowBox).rotation.z = Math.PI / 2;
const curtains = [-1, 1].map((side) => {
  const g = group(windowBox, side * 1.42, 0, 0.2);
  for (let i = 0; i < 6; i++) {
    const fold = cylinder(0.062, 0.075, 2.42, i % 2 ? pale : cloth, side * (-0.24 + i * 0.09), 0, (i % 2) * 0.035, g);
    fold.userData.i = i;
  }
  return g;
});
const plane = group(windowBox, 0, 0, 0);
const paper = mat('#ffffff', { roughness: 0.8, side: THREE.DoubleSide });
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
cylinder(0.24, 0.24, 0.06, yellow, 0, 0.03, 0, lamp);
cylinder(0.035, 0.035, 1, yellow, 0, 0.52, 0, lamp).rotation.z = -0.2;
put(new THREE.SphereGeometry(0.06, 20, 14), black, 0.1, 1.0, 0, lamp);
cylinder(0.035, 0.035, 0.95, yellow, -0.24, 1.28, 0.05, lamp).rotation.z = 0.88;
const shade = group(lamp, -0.6, 1.5, 0.14);
shade.rotation.z = -0.5;
put(new THREE.ConeGeometry(0.3, 0.4, 44, 1, true), mat('#ffc53d', { side: THREE.DoubleSide, clearcoat: 0.7 }), 0, 0, 0, shade);
const bulb = shine('#fff6d8', 2.4);
put(new THREE.SphereGeometry(0.12, 22, 16), bulb, 0, -0.12, 0, shade).userData.noShadow = true;
cylinder(0.12, 0.1, 0.26, white, 2.72, 1.96, -2.0);
for (let i = 0; i < 9; i++) {
  const l = put(new THREE.SphereGeometry(0.1, 14, 10), leaf[0], 2.72 + Math.cos(i * 2.4) * 0.07, 2.18 + i * 0.012, -2.0 + Math.sin(i * 2.4) * 0.07);
  l.scale.set(0.4, 1.2, 0.2);
  l.rotation.set(Math.sin(i * 2.4) * 0.7, -i * 2.4, Math.cos(i * 2.4) * 0.7);
}

/* ---------- Plant ---------- */
const plant = thing('plant', -3.7, 0.05, 3.05);
cylinder(0.42, 0.32, 0.7, white, 0, 0.35, 0, plant);
cylinder(0.43, 0.43, 0.08, blue, 0, 0.66, 0, plant);
cylinder(0.38, 0.38, 0.02, mat('#5a3a22', { roughness: 1 }), 0, 0.7, 0, plant);
const leaves = [];
for (let i = 0; i < 28; i++) {
  const a = i * 2.4;
  const g = group(plant, Math.cos(a) * 0.07, 0.68, Math.sin(a) * 0.07);
  const lean = 0.95 - i * 0.03;
  g.rotation.set(0, -a, 0);
  const inner = group(g, 0, 0, 0);
  inner.rotation.z = -lean;
  const long = 0.75 + i * 0.022;
  cylinder(0.018, 0.022, long * 0.7, leaf[0], 0, long * 0.35, 0, inner);
  const l = put(new THREE.SphereGeometry(0.3, 22, 16), leaf[i % 3 ? 0 : 1], 0, long, 0, inner);
  l.scale.set(0.14, 1.25, 0.5);
  leaves.push([g, inner, lean]);
}
const flowers = [0, 1, 2].map((i) => {
  const g = group(plant, [0.25, -0.12, 0.62][i], [2.1, 1.75, 1.6][i], [0.72, 0.95, 0.9][i]);
  for (let k = 0; k < 6; k++) put(new THREE.SphereGeometry(0.075, 16, 12), [red, white, yellow][i], Math.cos((k / 6) * TAU) * 0.11, Math.sin((k / 6) * TAU) * 0.11, 0, g).scale.z = 0.5;
  put(new THREE.SphereGeometry(0.07, 16, 12), i === 2 ? white : yellow, 0, 0, 0.02, g);
  g.visible = false;
  return g;
});

/* ---------- Sofa, side table, floor lamp ---------- */
const sofa = thing('sofa', -3.55, 0, 0.15);
box(1.35, 0.55, 2.5, blue, 0, 0.48, 0, 0.14, sofa);
box(0.42, 1.25, 2.5, blue, -0.55, 0.85, 0, 0.14, sofa);
for (const z of [-1.27, 1.27]) box(1.35, 0.85, 0.34, blue, 0, 0.6, z, 0.12, sofa);
for (const x of [-0.5, 0.5]) for (const z of [-1.15, 1.15]) cylinder(0.05, 0.035, 0.2, wood, x, 0.13, z, sofa);
const cushion = mat('#1f9dff', { roughness: 0.7 });
const seats = [-0.55, 0.55].map((z) => box(0.95, 0.2, 1.06, cushion, 0.15, 0.82, z, 0.09, sofa));
const pillows = [[yellow, 0.72], [white, -0.72], [red, -0.38]].map(([m, z], i) => {
  const o = box(0.2, 0.56, 0.56, mat(m.color, { roughness: 0.9 }), -0.17 + (i === 2 ? 0.16 : 0), 1.2 - (i === 2 ? 0.04 : 0), z, 0.1, sofa);
  o.rotation.set(i === 2 ? 0.5 : 0, 0, 0.3);
  return o;
});
// A folded blanket over the arm
box(1.0, 0.05, 0.42, mat('#ffffff', { roughness: 1 }), 0.12, 1.05, 1.27, 0.02, sofa);
box(1.0, 0.5, 0.05, mat('#ffffff', { roughness: 1 }), 0.12, 0.82, 1.47, 0.02, sofa);
for (const y of [0.68, 0.78]) box(1.01, 0.04, 0.055, blue, 0.12, y, 1.472, 0.01, sofa);
cylinder(0.26, 0.28, 0.05, black, -3.95, 0.07, -1.75);
cylinder(0.025, 0.025, 2.2, black, -3.95, 1.15, -1.75);
put(new THREE.CylinderGeometry(0.22, 0.34, 0.42, 44, 1, true), lantern('#ffffff', '#ffb648', 0.75, { side: THREE.DoubleSide, roughness: 0.9 }), -3.95, 2.4, -1.75);
put(new THREE.SphereGeometry(0.1, 18, 12), shine('#fff2cc', 1), -3.95, 2.34, -1.75).userData.noShadow = true;

const [TX, TZ] = [-0.75, 1.0];
cylinder(0.72, 0.72, 0.09, white, TX, 0.72, TZ);
cylinder(0.06, 0.06, 0.62, white, TX, 0.4, TZ);
cylinder(0.36, 0.4, 0.05, white, TX, 0.13, TZ);
const pad = new THREE.Group();
pad.position.set(TX + 0.3, 0.8, TZ + 0.42);
pad.rotation.y = 0.9;
scene.add(pad);
box(0.3, 0.05, 0.16, black, 0, 0, 0, 0.025, pad);
for (const x of [-0.12, 0.12]) {
  put(new THREE.SphereGeometry(0.06, 18, 12), black, x, -0.005, 0.05, pad);
  cylinder(0.022, 0.022, 0.05, blue, x * 0.6, 0.03, 0.02, pad);
}
const laptop = thing('laptop', TX - 0.08, 0.79, TZ - 0.1, 0.55);
box(0.82, 0.045, 0.56, steel, 0, 0, 0, 0.02, laptop);
box(0.7, 0.01, 0.26, black, 0, 0.022, -0.06, 0.004, laptop);
box(0.24, 0.01, 0.14, mat('#c9d3de'), 0, 0.022, 0.17, 0.004, laptop);
const lid = group(laptop, 0, 0.02, -0.27);
box(0.82, 0.55, 0.035, steel, 0, 0.27, 0, 0.02, lid);
lit(editor(900, 570, 60, 26), 0.76, 0.48, 0, 0.27, 0.02, lid);
const signs = [['</>', blue], ['{ }', yellow], ['( )', white], ['< >', red]].map(([c, m]) => {
  const o = letter3d(c, 0.24, m, laptop, 0, 0.3, -0.1, 0.35);
  o.visible = false;
  return o;
});

/* ---------- Server ---------- */
const server = thing('server', 3.6, 0.05, 0.9);
box(1.1, 1.9, 1.02, black, 0, 0.95, -0.04, 0.08, server);
const slot = mat('#263043', { roughness: 0.4, clearcoat: 0.4 });
const LEDS = ['#35e08d', '#28b4ff', '#ffc53d'].map((c) => new THREE.Color(c));
const slots = Array.from({ length: 5 }, (_, i) => {
  const g = group(server, 0, 0.35 + i * 0.31, 0.5);
  box(0.92, 0.24, 0.7, slot, 0, 0, -0.28, 0.03, g);
  box(0.26, 0.03, 0.04, steel, 0.24, 0, 0.09, 0.01, g);
  for (let k = 0; k < 4; k++) box(0.025, 0.12, 0.01, black, -0.02 - k * 0.05, 0, 0.073, 0.004, g);
  const dots = Array.from({ length: 3 }, (_, k) => {
    const o = put(new THREE.SphereGeometry(0.028, 14, 10), new THREE.MeshBasicMaterial({ color: LEDS[(i + k) % 3] }), -0.38 + k * 0.09, 0, 0.075, g);
    o.userData.noShadow = true;
    return o;
  });
  return [g, dots];
});

/* ---------- Robots that live here ---------- */
const guard = cutout(poses[2], 3.6, 1.94, 0.9, 0.95);
guard.userData.thing = 'robot';
const reader = cutout(poses[3], -3.95, 4.33, -0.55, 0.72);
void reader;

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
    steam.forEach((o, i) => {
      const k = (q * 1 + i / 16) % 1;
      o.visible = a > 0.3;
      o.material.opacity = Math.sin(k * Math.PI) * 0.5 * smooth((a - 0.3) / 0.7);
      o.position.set(mug.position.x + Math.sin(k * 5 + i * 1.7) * 0.07 * (0.4 + k), mug.position.y + 0.36 + k * 0.95, mug.position.z);
      o.scale.setScalar(0.4 + k * 1.1);
      o.quaternion.copy(camera.quaternion);
    });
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
    guard.position.y = 1.94 + 0.475 + Math.abs(Math.sin(a * Math.PI * 3)) * 0.12 * (1 - a);
  }],
  robot: [[5.6, 3.5, 4.4], [3.6, 2.75, 0.9], 34, (a, q) => {
    const k = clamp(a * 1.25);
    const hover = smooth(a * 1.6);
    const spin = smooth(k) * TAU * 2;
    guard.position.y = 1.94 + 0.475 + Math.sin(k * Math.PI) * 0.7 + hover * (0.28 + wave(q) * 0.06);
    guard.scale.set((Math.cos(spin) || 0.01) * (1 + hover * 0.35), 1 + hover * 0.35, 1);
    guard.material.map = poses[a === 0 ? 2 : Math.floor(((spin + Math.PI / 2) / Math.PI) % 4 + 2) % 4];
    guard.rotation.z = wave(q, 0.25) * 0.1 * hover;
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
      for (const o of g.children) move(o, 0, 0, wave(q, o.userData.i / 6 + i / 2) * 0.035 * smooth(a));
      move(g, (i ? 1 : -1) * away, 0, 0);
    });
    sashes.forEach((g, i) => (g.rotation.y = (i ? 1 : -1) * 1.75 * spring(a * 1.6 - 0.1) * (a ? 1 : 0)));
    clouds.forEach((g, i) => move(g, Math.sin(q * TAU + i * 2) * 0.06 * smooth(a) - 0.0, 0, 0));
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
    const run = smooth(a);
    hands[0].rotation.z = -((10 / 12) * TAU + run * TAU);
    hands[1].rotation.z = -((10 / 60) * TAU + run * TAU * 4);
    hands[2].rotation.z = -(0.55 * TAU + run * TAU * 6 + (a === 1 ? q : 0) * TAU);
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
window.clips = Object.keys(ACTS);
let clip = null;
/** From now on `t` runs through a clip (0 to 1 there, 1 to 2 the part that repeats), or the film again. */
window.setClip = (name) => {
  if (clip) act(clip, 0, 0);
  clip = name;
  night = DARK;
};
const act = (name, a, q) => ACTS[name][3](a, q);
for (const name of window.clips) act(name, 0, 0);
night = DARK;

const aimAt = (x, y, z, a, b, c, fov, roll) => {
  camera.position.set(x, y, z);
  camera.fov = fov;
  camera.up.set(0, 1, 0);
  camera.lookAt(a, b, c);
  camera.rotateZ(roll);
};
const place = (t) => {
  if (clip) {
    const [eye, target, lens] = ACTS[clip];
    const e = seg(t, 0, 26 / 36);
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
  }
  scene.background.copy(BACK).lerp(NIGHT, night);
  scene.environmentIntensity = lerp(0.32, 0.05, night);
  for (const [m, day, left] of shining) m.color.setScalar(1).lerp(left, night).multiply(day).multiplyScalar(m.userData.twinkle ?? 1);
  for (const [m, own] of glowing) m.emissive.copy(own).multiplyScalar(night);
  dusk.opacity = night;
  stars.visible = night > 0;
  const dim = lerp(1, 0.72, night);
  for (const o of [guard, reader]) o.material.color.setScalar(dim);
  glow.glowAt.value.set(1.85, 3.2, -2.96);
  glow.glowTo.value.set(-0.45, -0.88, 0.1).normalize();
  glow.glowShine.value.set(9, 6.4, 3.1).multiplyScalar(night);
  glow.hazeAt.value.set(0.2, 3.0, -1.9);
  glow.hazeShine.value.set(0.35, 0.85, 1.9).multiplyScalar(night * 1.7);
  glow.warmAt.value.set(-3.8, 2.25, -1.6);
  glow.warmShine.value.set(4.1, 2.15, 1.4).multiplyScalar(night);

  const u = screen.uniforms;
  u.roll.value = clamp((clip ? STOP : t) / 0.62) * 0.55;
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
const sun = V(5, 8.5, 6.5);
let bakedFor = '';
/** The film stands still, so once is enough. In a clip things move, and so do their shadows. */
const light = (t) => {
  // Nothing but the camera moves in the first quarter. After that every second frame gets new light
  const step = Math.round(t * 36);
  const key = !clip || t < 0.25 ? 'still' : `${clip} ${t === 1 ? 'end' : t > 1 ? 100 + ((Math.round((t - 1) * 24) + 1) >> 1) : step >> 1}`;
  if (key === bakedFor) return;
  bakedFor = key;
  bake({ sun, middle: V(0, 2, 0), span: 7.2, sunPower: lerp(3.1, 0.2, night), skyPower: lerp(1.5, 0.26, night) });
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
window.spots = () => outlines(STOP);
window.ready = { scene: 'room', size: SAVE, clips: window.clips.length };
