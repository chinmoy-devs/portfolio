// The cover of every article as a small 3D scene. The light moves a little from sample to sample,
// and the mean of all samples has soft shadows and smooth edges.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const [W, H] = [1600, 1000];
const SAMPLES = 72;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 1;
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.append(renderer.domElement);
const studio = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;

let scene;
const add = (object, x = 0, y = 0, z = 0, turn = [0, 0, 0]) => {
  object.position.set(x, y, z);
  object.rotation.set(...turn);
  scene.add(object);
  return object;
};
const gloss = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.18, ...more });
const glow = (color, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
const mesh = (geometry, material) => Object.assign(new THREE.Mesh(geometry, material), { castShadow: !material.isMeshBasicMaterial, receiveShadow: true });
const box = (w, h, d, color, r = 0.12, more) => mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2, h / 2, d / 2)), color.isMaterial ? color : gloss(color, more));
const ball = (r, material) => mesh(new THREE.SphereGeometry(r, 48, 32), material);
const tube = (points, r, material) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 60, r, 12), material);

/** Words on a face: a flat, see-through sheet. */
function label(text, w, h, { color = '#fff', weight = 800, size = 0.62, wide = 112, mono = false, align = 'center' } = {}) {
  const canvas = document.createElement('canvas');
  const k = 1200 / Math.max(w, h);
  [canvas.width, canvas.height] = [Math.round(w * k), Math.round(h * k)];
  const g = canvas.getContext('2d');
  const lines = text.split('\n');
  const px = (canvas.height / lines.length) * size;
  g.font = mono ? `700 ${px}px Consolas` : `${weight} ${px}px Archivo`;
  if (!mono) g.fontStretch = wide > 110 ? 'expanded' : 'normal';
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  lines.forEach((line, i) => {
    const m = g.measureText('H');
    g.fillText(line, align === 'center' ? canvas.width / 2 : canvas.width * 0.03, ((i + 0.5) * canvas.height) / lines.length + m.actualBoundingBoxAscent / 2, canvas.width * 0.94);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5 }));
  sheet.receiveShadow = true;
  return sheet;
}
/** A block with words on its front. */
function sign(text, w, h, d, color, options = {}, r = 0.16, more = {}) {
  const group = new THREE.Group();
  const words = label(text, w * 0.92, h * 0.92, options);
  words.position.z = d / 2 + 0.012;
  group.add(box(w, h, d, color, r, more), words);
  return group;
}

/** Each scene builds itself and returns how it is seen. */
const SCENES = {
  async 'does-ai-see-images'() {
    const image = await createImageBitmap(await (await fetch('/public/robots/blue-3.webp')).blob());
    const read = (columns, rows) => {
      const g = Object.assign(document.createElement('canvas'), { width: columns, height: rows }).getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.fillStyle = '#0b1c4d';
      g.fillRect(0, 0, columns, rows);
      const scale = Math.max(columns / image.width, rows / image.height) * 0.98;
      g.drawImage(image, (columns - image.width * scale) / 2, (rows - image.height * scale) / 2, image.width * scale, image.height * scale);
      return g.getImageData(0, 0, columns, rows).data;
    };
    const fine = 72, coarse = 9, size = 9; // fine must be a multiple of coarse
    const [a, b] = [read(fine, fine), read(coarse, coarse)];
    const step = size / fine;
    const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(step * 0.94, step * 0.94, 0.5), gloss('#fff', { roughness: 0.45 }), fine * fine);
    const place = new THREE.Matrix4();
    let n = 0;
    for (let y = 0; y < fine; y++)
      for (let x = 0; x < fine; x++) {
        if (x >= fine * (5 / 9)) continue;
        const i = (y * fine + x) * 4;
        const colour = new THREE.Color().setRGB(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255, THREE.SRGBColorSpace);
        const light = (a[i] + a[i + 1] + a[i + 2]) / 765;
        cubes.setMatrixAt(n, place.makeTranslation(-size / 2 + (x + 0.5) * step, size / 2 - (y + 0.5) * step, light * 0.5));
        cubes.setColorAt(n++, colour);
      }
    cubes.count = n;
    cubes.castShadow = cubes.receiveShadow = true;
    add(cubes, 0, 0, 0);
    const big = size / coarse;
    for (let y = 0; y < coarse; y++)
      for (let x = 5; x < coarse; x++) {
        const i = (y * coarse + x) * 4;
        const mean = Math.round((b[i] + b[i + 1] + b[i + 2]) / 3);
        const colour = new THREE.Color().setRGB(b[i] / 255, b[i + 1] / 255, b[i + 2] / 255, THREE.SRGBColorSpace);
        const far = (x - 4) * 0.16;
        const cube = sign(String(mean), big * 0.93, big * 0.93, 0.5, `#${colour.getHexString()}`, { color: mean > 140 ? '#04102e' : '#fff', size: 0.5 }, 0.07, { clearcoat: 0, roughness: 0.75 });
        add(cube, -size / 2 + (x + 0.5) * big + far, size / 2 - (y + 0.5) * big, 0.2 + rnd(0, 0.5) * (x - 4) * 0.5);
      }
    return { back: '#1238c9', wall: -0.4, eye: V(3.6, -0.8, 17.2), at: V(0.35, 0.05, 0), fov: 34, light: V(-6, 7, 10) };
  },
  'how-does-ai-think'() {
    const layers = [5, 8, 8, 8, 5].map((count, x) => Array.from({ length: count }, (_, i) => V((x - 2) * 2.15, (i - (count - 1) / 2) * 0.98, rnd(-0.7, 0.7))));
    const path = [2, 5, 2, 4, 2];
    layers.forEach((nodes, x) => {
      nodes.forEach((p, i) => {
        const on = path[x] === i;
        add(ball(on ? 0.36 : 0.26, on ? glow('#7fd0ff', 1.6) : gloss('#4a7dff', { roughness: 0.18 })), ...p);
        (layers[x + 1] ?? []).forEach((q, j) => {
          const hot = on && path[x + 1] === j;
          if (hot || rnd() < 0.5) add(tube([p, q], hot ? 0.055 : 0.012, hot ? glow('#7fd0ff', 1.5) : gloss('#8fa6ff')));
        });
      });
    });
    add(tube([V(-6.3, 0, 0), layers[0][2]], 0.055, glow('#7fd0ff', 1.5)));
    add(tube([layers[4][2], V(6.3, 0, 0)], 0.055, glow('#7fd0ff', 1.5)));
    add(sign('?', 1.9, 1.9, 0.6, '#ff5da8', { size: 0.8 }), -7, 0, 0.2, [0, 0.35, 0]);
    add(sign('rabbit', 3.3, 1.5, 0.6, '#ffc02e', { color: '#221500', size: 0.56 }), 7.3, 0, 0.2, [0, -0.35, 0]);
    return { back: '#1b0f52', wall: -2.4, eye: V(0, 1.2, 21.5), at: V(0.45, 0, 0), fov: 32, light: V(-4, 9, 10), ambient: 0.5 };
  },
  'what-an-ai-looks-like'() {
    const dark = gloss('#11151d', { roughness: 0.4, metalness: 0.5 });
    const face = gloss('#1d2430', { roughness: 0.5, metalness: 0.6 });
    const rack = (x, z, turn) => {
      const group = new THREE.Group();
      group.add(box(1.9, 5.2, 2, dark, 0.05));
      for (let i = 0; i < 16; i++) {
        const y = -2.3 + i * 0.305;
        const tray = box(1.66, 0.25, 0.1, face, 0.03);
        tray.position.set(0, y, 1.02);
        group.add(tray);
        for (let k = 0; k < 9; k++) {
          const hole = mesh(new THREE.BoxGeometry(0.1, 0.13, 0.02), gloss('#05070a'));
          hole.position.set(-0.72 + k * 0.125, y, 1.075);
          group.add(hole);
        }
        for (let k = 0; k < 3; k++) {
          const lamp = mesh(new THREE.BoxGeometry(0.075, 0.05, 0.02), glow(rnd() < 0.82 ? '#2aa5ff' : '#5dffb0', rnd(0.8, 2)));
          lamp.position.set(0.48 + k * 0.12, y, 1.08);
          group.add(lamp);
        }
      }
      const strip = mesh(new THREE.BoxGeometry(0.05, 4.9, 0.03), glow('#1f9bff', 2));
      strip.position.set(-0.9, 0, 1.03);
      group.add(strip);
      add(group, x, 2.6, z, [0, turn, 0]);
    };
    for (let i = 0; i < 9; i++) {
      rack(-3.3, 4 - i * 2.02, Math.PI / 2);
      rack(3.3, 4 - i * 2.02, -Math.PI / 2);
    }
    for (let i = 0; i < 6; i++) {
      const lamp = mesh(new THREE.BoxGeometry(1.5, 0.04, 0.3), glow('#bfe2ff', 2.4));
      add(lamp, 0, 5.9, 3 - i * 3);
      const point = new THREE.PointLight('#8fc8ff', 16, 14);
      add(point, 0, 5.4, 3 - i * 3);
    }
    add(mesh(new THREE.BoxGeometry(12, 0.1, 40), gloss('#0c1016', { roughness: 0.16, metalness: 0.3 })), 0, -0.05, -8);
    add(mesh(new THREE.BoxGeometry(12, 0.1, 40), gloss('#090c12')), 0, 6.1, -8);
    scene.fog = new THREE.Fog('#0a2a57', 9, 27);
    return { back: '#0a2a57', eye: V(1.15, 2.1, 9.4), at: V(-0.5, 2.5, 0), fov: 46, light: V(1, 5.5, 8), power: 0.5, ambient: 0.25 };
  },
  'why-ai-makes-things-up'() {
    const shape = new THREE.Group();
    shape.add(box(7.4, 4.3, 0.9, '#ffffff', 0.45));
    const tail = mesh(new THREE.ConeGeometry(0.75, 1.7, 4, 1), gloss('#ffffff'));
    tail.position.set(-2.5, -2.5, 0);
    tail.rotation.set(0, Math.PI / 4, 0.5);
    shape.add(tail);
    const words = label('Yes, I am\n100% sure.', 6, 2.7, { color: '#0a0a0a', size: 0.7, align: 'left' });
    words.position.set(-0.15, 0.1, 0.47);
    shape.add(words);
    add(shape, -1.5, 0.35, 0, [0, 0.22, 0]);
    const letters = 'MATAVAVIANCA1998?§31'.split('');
    letters.forEach((letter, i) => {
      const far = (i / letters.length) ** 0.8;
      const s = rnd(0.62, 0.95) * (1.1 - far * 0.35);
      add(sign(letter, s, s, s * 0.6, ['#028bef', '#ffd23e', '#111318', '#ffffff'][i % 4], { color: i % 4 === 1 || i % 4 === 3 ? '#111' : '#fff', size: 0.75 }, 0.1), 2.7 + far * 3.5 + rnd(-0.3, 0.3), 2.3 - rnd(0, 5) * (0.55 + far * 0.45), 0.6 + rnd(0, 1.6), [rnd(-0.6, 0.6), rnd(-0.6, 0.4), rnd(-0.9, 0.9)]);
    });
    return { back: '#ff5a3c', wall: -1.2, eye: V(1, 0.4, 15), at: V(0.6, -0.1, 0), fov: 34, light: V(-5, 8, 10) };
  },
  'why-ai-miscounts-letters'() {
    [['st', 2.5, '#ff3d6e'], ['raw', 3.4, '#ff9d1c'], ['berry', 4.6, '#7a3cff']].reduce((x, [text, w, colour], i) => {
      add(sign(text, w, 2.7, 1.4, colour, { size: 0.72 }, 0.28), x + w / 2, 1.36, 0, [0, [0.12, 0, -0.1][i], 0]);
      return x + w + 0.42;
    }, -5.7);
    // The fruit itself
    const profile = [[0, -1.5], [0.35, -1.42], [0.8, -0.95], [1.12, -0.2], [1.2, 0.35], [1.0, 0.8], [0.5, 1.02], [0, 1.05]].map(([x, y]) => new THREE.Vector2(x, y));
    const fruit = new THREE.Group();
    const curve = new THREE.SplineCurve(profile);
    fruit.add(mesh(new THREE.LatheGeometry(curve.getPoints(60), 64), gloss('#f0142f', { roughness: 0.2, clearcoat: 1 })));
    for (let i = 0; i < 90; i++) {
      const p = curve.getPoint(0.12 + (0.74 * (i + 0.5)) / 90);
      const turn = i * 2.4;
      const pip = mesh(new THREE.SphereGeometry(0.055, 12, 8), gloss('#ffd866'));
      pip.scale.set(0.7, 1.3, 0.5);
      pip.position.set(Math.sin(turn) * p.x, p.y, Math.cos(turn) * p.x);
      pip.rotation.y = turn;
      fruit.add(pip);
    }
    for (let i = 0; i < 7; i++) {
      const leaf = mesh(new THREE.ConeGeometry(0.26, 1.05, 12), gloss('#1f9e4a'));
      leaf.scale.z = 0.3;
      const turn = (i / 7) * Math.PI * 2;
      leaf.position.set(Math.sin(turn) * 0.5, 1.1, Math.cos(turn) * 0.5);
      leaf.rotation.set(1.75, turn, 0, 'YXZ');
      fruit.add(leaf);
    }
    fruit.add(Object.assign(mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.7, 12), gloss('#3f8f3b')), {}));
    fruit.children.at(-1).position.y = 1.35;
    add(fruit, -1.15, 4.12, 0.1, [0.1, 0.4, -0.12]);
    return { back: '#ffd4e0', floor: 0, eye: V(-1.5, 4.4, 16.5), at: V(0.2, 2.75, 0), fov: 29, light: V(-6, 10, 8) };
  },
  'nextjs-16-in-one-year'() {
    ['16.0', '16.1', '16.2', '16.3', '16.4', '16.5'].forEach((name, i) => {
      const last = i === 5;
      const h = 0.9 + i * 0.86;
      add(box(1.9, h, 2.6, last ? '#028bef' : '#f4f6f9', 0.12), -5.2 + i * 2.03, h / 2, 0);
      const top = label(name, 1.7, 0.7, { color: last ? '#fff' : '#111', size: 0.85 });
      add(top, -5.2 + i * 2.03, h - 0.55, 1.315);
    });
    const block = new THREE.Group();
    block.add(box(1.5, 1.5, 1.5, '#0b0b0b', 0.2));
    const n = label('N', 1.2, 1.2, { size: 0.95 });
    n.position.z = 0.765;
    block.add(n);
    add(block, 4.95, 6.05, 0.1, [0, -0.25, 0]);
    return { back: '#b7d9ff', floor: 0, eye: V(-3.6, 5.6, 16.5), at: V(0, 3.05, 0), fov: 35, light: V(-7, 11, 9) };
  },
  'react-compiler-usememo'() {
    const ring = mesh(new THREE.TorusGeometry(2.6, 0.34, 40, 120), gloss('#028bef', { roughness: 0.15 }));
    add(ring, 0, 2.95, 0, [0, Math.PI / 2 - 0.42, 0]);
    add(mesh(new THREE.TorusGeometry(2.22, 0.06, 20, 120), glow('#9fdcff', 1.7)), 0, 2.95, 0, [0, Math.PI / 2 - 0.42, 0]);
    const code = (w, h, colours, x, y, z, turn) => {
      const group = new THREE.Group();
      group.add(box(w, h, 0.4, '#14121f', 0.2));
      colours.forEach(([indent, long, colour], i) => {
        const bar = box(long, 0.2, 0.08, gloss(colour, { roughness: 0.5 }), 0.09);
        bar.position.set(-w / 2 + 0.4 + indent + long / 2, h / 2 - 0.55 - i * 0.44, 0.24);
        group.add(bar);
      });
      add(group, x, y, z, turn);
    };
    const [p, b, y, w] = ['#ff6bd6', '#4db5ff', '#ffd23e', '#ffffff'];
    code(3.7, 2.9, [[0, 1.6, p], [0.4, 2.1, w], [0.4, 1.3, b], [0.8, 1.7, w], [0, 0.6, p]], -4.6, 2.95, 1.6, [0, 0.42, 0]);
    code(4.3, 5, [[0, 1.6, p], [0.4, 2.1, w], [0.4, 1.4, y], [0.8, 1.9, b], [0.4, 1.4, y], [0.8, 2.2, w], [0.4, 1.4, y], [0.8, 1.7, b], [0.4, 1.4, y], [0, 0.6, p]], 4.6, 2.95, -1.2, [0, 0.12, 0]);
    for (let i = 0; i < 4; i++) add(box(0.72, 0.72, 0.72, y, 0.14), 2.2 + i * 1.05, 0.37, 2.6, [0, 0.3 + i * 0.4, 0]);
    return { back: '#cdbcff', floor: 0, eye: V(0.8, 4, 16.5), at: V(0.1, 2.7, 0), fov: 33, light: V(-6, 11, 9) };
  },
  'react2shell-explained'() {
    const server = new THREE.Group();
    server.add(box(6.2, 6, 3, '#171b26', 0.2, { metalness: 0.4 }));
    for (let i = 0; i < 5; i++) {
      if (i === 2) continue;
      const tray = box(5.5, 0.86, 0.16, '#262d3d', 0.08, { metalness: 0.4 });
      tray.position.set(0, 2.2 - i * 1.1, 1.52);
      server.add(tray);
      for (let k = 0; k < 4; k++) {
        const lamp = mesh(new THREE.SphereGeometry(0.07, 16, 12), glow(k ? '#2aa5ff' : '#ff3b4e', 1.8));
        lamp.position.set(1.5 + k * 0.32, 2.2 - i * 1.1, 1.62);
        server.add(lamp);
      }
      const slot = box(2.6, 0.16, 0.05, '#0a0c12', 0.03);
      slot.position.set(-1.1, 2.2 - i * 1.1, 1.6);
      server.add(slot);
    }
    const mouth = mesh(new THREE.BoxGeometry(5.3, 0.8, 0.1), glow('#ff2d3f', 1.5));
    mouth.position.set(0, 0, 1.5);
    server.add(mouth);
    add(server, 2.9, 3, -0.6, [0, -0.35, 0]);
    const envelope = new THREE.Group();
    envelope.add(box(3.4, 2.2, 0.16, '#ffffff', 0.08));
    const fold = (from, to) => {
      const line = tube([V(...from), V(...to)], 0.035, gloss('#c9ced8'));
      envelope.add(line);
    };
    fold([-1.62, 1.0, 0.09], [0, -0.15, 0.09]);
    fold([1.62, 1.0, 0.09], [0, -0.15, 0.09]);
    const seal = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 40), gloss('#ff2d3f'));
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, -0.15, 0.12);
    envelope.add(seal);
    add(envelope, -3.1, 3.1, 3.1, [-0.95, 0.55, 0.12]);
    const shell = new THREE.Group();
    shell.add(box(3.9, 2.3, 0.25, '#05070b', 0.16));
    const words = label('> whoami\nroot', 3.3, 1.5, { mono: true, color: '#7dffb2', size: 0.68, align: 'left' });
    words.position.z = 0.14;
    shell.add(words);
    add(shell, -4.1, 1.17, 1.2, [0, 0.3, 0]);
    const red = new THREE.PointLight('#ff4050', 40, 12);
    add(red, 1.2, 3, 3.6);
    return { back: '#5a0f1f', floor: 0, eye: V(-0.8, 4.2, 15.5), at: V(0, 2.8, 0), fov: 33, light: V(-6, 11, 9), ambient: 0.6 };
  },
  'css-svh-mobile-overlap'() {
    [[5.1, -3.9, 0], [5.9, 0, 1], [6.7, 4.0, 0]].forEach(([h, x, bad]) => {
      const phone = new THREE.Group();
      phone.add(box(3.05, h, 0.34, '#101114', 0.3));
      const screen = box(2.8, h - 0.25, 0.05, gloss('#ffffff', { roughness: 0.5 }), 0.02);
      screen.position.z = 0.16;
      phone.add(screen);
      const top = h / 2 - 0.13;
      const share = h < 5.5 ? 0.33 : 0.45;
      const picture = box(2.8, h * share, 0.02, '#028bef', 0.01);
      picture.position.set(0, top - (h * share) / 2, 0.2);
      phone.add(picture);
      const face = ball(0.62, gloss('#ffd23e'));
      face.scale.z = 0.3;
      face.position.set(0, top - h * share * 0.52, 0.28);
      phone.add(face);
      const y = bad ? -0.62 : top - h * share - 0.62;
      const title = label('I build\nwebsites', 2.4, 1.15, { color: bad ? '#ff2d3f' : '#0a0a0a', size: 0.86, align: 'left' });
      title.position.set(0, y, 0.215);
      phone.add(title);
      const low = -h / 2 + 0.3;
      [0.5, 0.92, 1.2, 1.48].forEach((up, i) => {
        const bar = i ? box([0, 1.5, 2.2, 2.35][i], 0.15, 0.03, '#8b93a1', 0.06) : box(1.4, 0.46, 0.05, '#0a0a0a', 0.2);
        bar.position.set(-1.18 + [0.7, 0.75, 1.1, 1.17][i], low + (i ? up + (bad ? 0.4 : 0) : 0.3), 0.23);
        phone.add(bar);
      });
      add(phone, x, h / 2 + 0.02, bad ? 0.8 : 0, [-0.05, x * -0.045, 0]);
    });
    return { back: '#ffd23e', floor: 0, eye: V(0, 4.3, 16.8), at: V(0, 3.2, 0), fov: 32, light: V(-6, 11, 10) };
  },
  'php-8-6-new-features'() {
    const digit = (text, w, x, colour, turn) => add(sign(text, w, 3.9, 1.7, colour, { size: 0.94 }, 0.35), x, 1.97, 0, [0, turn, 0]);
    digit('8', 3.3, -3.15, '#6a5cff', 0.12);
    add(ball(0.52, gloss('#ffffff', { roughness: 0.15 })), -0.95, 0.52, 0.7);
    digit('6', 3.3, 1.2, '#6a5cff', -0.05);
    const row = [['f(', '#14122b'], ['?', '#ffc02e'], [')', '#14122b']];
    row.forEach(([text, colour], i) => add(sign(text, 1.35, 1.35, 0.8, colour, { size: 0.76, color: i === 1 ? '#1d1200' : '#fff' }, 0.18), 3.1 + i * 1.6, i === 1 ? 1.75 : 0.69, 2.7 - i * 0.25, [0, -0.16, i === 1 ? 0.14 : 0]));
    return { back: '#c5c0ff', floor: 0, eye: V(0.9, 4.2, 15), at: V(1, 1.85, 0), fov: 33, light: V(-6, 10, 9) };
  },
  'laravel-13-upgrade'() {
    add(sign('12', 4.1, 3.4, 2.4, '#ffffff', { color: '#ff2d20', size: 0.9 }, 0.3), -4.1, 1.72, -0.4, [0, 0.14, 0]);
    add(sign('13', 4.5, 4.7, 2.4, '#ff2d20', { size: 0.8 }, 0.3), 3.9, 2.37, -0.4, [0, -0.14, 0]);
    // Planks from the one to the other
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      add(box(0.62, 0.16, 1.7, '#8a5a34', 0.05, { clearcoat: 0.1, roughness: 0.6 }), -1.75 + t * 3.2, 3.42 + t * 1.2 - Math.sin(t * Math.PI) * 0.45, -0.4, [0, 0, 0.32 - Math.cos(t * Math.PI) * 0.25]);
    }
    const list = new THREE.Group();
    list.add(box(2.3, 2.9, 0.16, '#ffffff', 0.12));
    for (let i = 0; i < 4; i++) {
      const tick = label('✓', 0.5, 0.5, { color: '#fff', size: 0.9 });
      const square = box(0.42, 0.42, 0.1, i < 3 ? '#028bef' : '#d6dae2', 0.08);
      square.position.set(-0.7, 0.95 - i * 0.63, 0.09);
      if (i < 3) {
        tick.position.set(-0.7, 0.95 - i * 0.63, 0.16);
        list.add(tick);
      }
      const bar = box([1.1, 0.85, 1.15, 0.7][i], 0.14, 0.05, '#20242e', 0.05);
      bar.position.set(-0.3 + [1.1, 0.85, 1.15, 0.7][i] / 2, 0.95 - i * 0.63, 0.09);
      list.add(square, bar);
    }
    add(list, -0.3, 1.42, 2.9, [-0.12, 0.05, 0]);
    return { back: '#ffc9c2', floor: 0, eye: V(0, 4.4, 15.5), at: V(0, 2.2, 0), fov: 34, light: V(-6, 11, 9) };
  },
  'laravel-n-plus-1'() {
    const page = new THREE.Group();
    page.add(box(3.4, 5.6, 0.4, '#ffffff', 0.2));
    for (let i = 0; i < 9; i++) {
      const row = box(2.7, 0.36, 0.08, i ? '#dfe5ee' : '#028bef', 0.1);
      row.position.set(0, 2.25 - i * 0.55, 0.22);
      page.add(row);
    }
    add(page, -5.4, 2.85, 0, [0, 0.5, 0]);
    for (let i = 0; i < 3; i++) {
      const disc = mesh(new THREE.CylinderGeometry(1.75, 1.75, 1.35, 90), gloss('#ffc02e', { roughness: 0.22 }));
      add(disc, 5.3, 0.7 + i * 1.65, -0.2);
      add(ball(0.12, glow('#ffffff', 1.4)), 4.25, 0.7 + i * 1.65, 1.28);
    }
    for (let i = 0; i < 100; i++) {
      const y = 0.4 + (i / 99) * 4.7;
      const lift = rnd(-0.5, 0.9);
      add(tube([V(-4, y, 0.3 + rnd(-0.6, 0.6)), V(-1.3, y + lift, rnd(-1.3, 1.6)), V(1.6, 0.6 + rnd() * 4.2, rnd(-1.2, 1.5)), V(4, 0.4 + rnd() * 4, rnd(-0.7, 0.7))], 0.02, gloss(rnd() < 0.5 ? '#ffffff' : '#9ff0e4')));
    }
    add(tube([V(-4, 5.35, 0.5), V(-1, 6.3, 0.6), V(1.8, 5.9, 0.5), V(4.1, 4.1, 0.6)], 0.17, gloss('#028bef', { roughness: 0.15 })));
    return { back: '#0aa794', floor: 0, eye: V(0, 4.6, 17), at: V(0, 2.95, 0), fov: 34, light: V(-6, 11, 9) };
  },
};

/* ---------- The mean of many renders ---------- */
const target = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const [one, sum] = [target(), new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType })];
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = (fragment, blending) =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, k: { value: 1 } },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float k; varying vec2 v; ${fragment}`,
      blending, depthTest: false, depthWrite: false, transparent: true,
    })
  );
const plus = quad('void main() { gl_FragColor = vec4(min(texture2D(map, v).rgb, 6.) * k, 1.); }', THREE.CustomBlending);
Object.assign(plus.material, { blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
// A soft shoulder for the brightest parts, then the screen's own curve
const show = quad(
  `vec3 soft(vec3 c) { vec3 over = max(c - .8, 0.); return min(c, .8) + .2 * over / (over + .35); }
   void main() { vec3 c = soft(texture2D(map, v).rgb); vec2 p = v - .5; c *= 1. - dot(p, p) * .28;
   gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }`,
  THREE.NoBlending
);

window.names = Object.keys(SCENES);
window.draw = async (name) => {
  seed = 7;
  scene = new THREE.Scene();
  scene.environment = studio;
  const { back, wall, floor, eye, at, fov, light, power = 1, ambient = 0.55 } = await SCENES[name]();
  scene.background = new THREE.Color(back);
  scene.environmentIntensity = ambient;
  const ground = new THREE.MeshStandardMaterial({ color: back, roughness: 1, envMapIntensity: 0.75 });
  if (wall !== undefined) add(mesh(new THREE.PlaneGeometry(90, 90), ground), 0, 0, wall);
  if (floor !== undefined) {
    // Floor and wall in one piece, with a round corner, so that no edge shows
    const profile = new THREE.Shape();
    profile.moveTo(30, 0).lineTo(-6, 0).quadraticCurveTo(-13, 0, -13, 7).lineTo(-13, 40);
    const points = profile.getPoints(40);
    const sheet = new THREE.BufferGeometry();
    sheet.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(({ x, y }) => [-50, y, x, 50, y, x]), 3));
    sheet.setIndex(points.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]));
    sheet.computeVertexNormals();
    ground.side = THREE.DoubleSide;
    add(mesh(sheet, ground));
  }
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 200);
  camera.position.copy(eye);
  camera.lookAt(at);
  const sun = new THREE.DirectionalLight('#fff6ea', 1.75 * power);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 60 });
  Object.assign(sun.shadow, { bias: -0.0006, normalBias: 0.02 });
  scene.add(sun);

  renderer.setRenderTarget(sum);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.autoClear = true;
  for (let i = 0; i < SAMPLES; i++) {
    // Half of the light comes from a lamp, half from everywhere above, as from a bright sky
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / SAMPLES);
    const lamp = i % 3 !== 0;
    sun.position.copy(lamp ? V(light.x + Math.cos(a) * r * 3.4, light.y + Math.sin(a) * r * 3.4, light.z + Math.sin(a * 1.7) * 2) : V(Math.cos(a) * r * 14, 12, 3 + Math.sin(a) * r * 14));
    camera.setViewOffset(W, H, (i * 0.754) % 1 - 0.5, (i * 0.569) % 1 - 0.5, W, H);
    renderer.setRenderTarget(one);
    renderer.render(scene, camera);
    plus.material.uniforms.map.value = one.texture;
    plus.material.uniforms.k.value = 1 / SAMPLES;
    renderer.autoClear = false;
    renderer.setRenderTarget(sum);
    renderer.render(plus, flat);
    renderer.autoClear = true;
  }
  show.material.uniforms.map.value = sum.texture;
  renderer.setRenderTarget(null);
  renderer.render(show, flat);
  return renderer.domElement.toDataURL('image/png');
};
await document.fonts.load('800 40px Archivo');
window.ready = true;
