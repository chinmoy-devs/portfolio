// The scroll film: portal, tunnel, a cloud of tiles that turns out to be the portrait, and out again.
// Everything is a pure function of the moment t (0 to 1), which `place` sets up.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const q = new URLSearchParams(location.search);
// Drawn larger than it is saved, which keeps the neon edges smooth
const OVER = +q.get('over');
const W = Math.round(q.get('w') * OVER);
const H = Math.round(q.get('h') * OVER);
const TALL = H > W;
const BLUE = new THREE.Color('#028bef');
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v) => Math.min(1, Math.max(0, v));
const soft = (t) => t * t * t * (t * (6 * t - 15) + 10);
const seg = (t, a, b, e = soft) => e(clamp((t - a) / (b - a)));
let seed = 7;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H);
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.Fog(0x000000, 20, 125);
const camera = new THREE.PerspectiveCamera(TALL ? 69.5 : 59.5, W / H, 0.1, 600);

/* ---------- Tunnel ---------- */
const LENGTH = 165;
const bend = (z) => {
  const k = clamp(-z / 60);
  return V(Math.sin(z * 0.042) * 8 * k * k, Math.sin(z * 0.03) * 4.5 * k * k, z);
};
const twist = (z) => Math.sin(clamp((-z - 26) / (LENGTH - 26)) * Math.PI) * 1.2;
const R = 9; // centre to corner
const corner = (i, r = R) => V(Math.sin((i * 2 * Math.PI) / 3) * r, Math.cos((i * 2 * Math.PI) / 3) * r, 0);

const STEP = 3;
const PER_SIDE = 11;
const rings = Math.floor(LENGTH / STEP);
const metal = new THREE.MeshStandardMaterial({ color: 0x16212d, metalness: 0.5, roughness: 0.3 });
const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal, rings * 3 * PER_SIDE);
const lit = [];
{
  const m = new THREE.Matrix4();
  let n = 0;
  for (let r = 0; r < rings; r++) {
    const z = -r * STEP;
    const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), twist(z));
    for (let s = 0; s < 3; s++) {
      const a = corner(s, R * 1.22);
      const b = corner(s + 1, R * 1.22);
      const side = Math.atan2(b.y - a.y, b.x - a.x);
      const out = a.clone().add(b).normalize();
      for (let k = 0; k < PER_SIDE; k++) {
        const push = rnd() ** 2 * 1.5;
        const p = a.clone().lerp(b, (k + 0.5) / PER_SIDE).addScaledVector(out, 1.2 - push);
        p.applyQuaternion(turn).add(bend(z));
        const rot = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), side).premultiply(turn);
        const long = a.distanceTo(b) / PER_SIDE;
        blocks.setMatrixAt(n, m.compose(p, rot, V(long * 0.94, 2.4, STEP * (rnd() < 0.3 ? 0.6 : 0.95))));
        blocks.setColorAt(n++, new THREE.Color().setScalar(0.5 + rnd() * 0.9));
        if (rnd() < 0.07) lit.push([p.clone().addScaledVector(out.clone().applyQuaternion(turn), -1.26), rot, long]);
      }
    }
  }
  scene.add(blocks);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 0.16), new THREE.MeshBasicMaterial(), lit.length);
  lit.forEach(([p, rot, long], i) => {
    lamps.setMatrixAt(i, m.compose(p, rot, V(long * 0.7, 1, 1)));
    lamps.setColorAt(i, rnd() < 0.25 ? new THREE.Color(1.6, 1.8, 2) : BLUE.clone().multiplyScalar(2.2));
  });
  scene.add(lamps);
}
const frame = (r, thick, depth) => {
  const shape = new THREE.Shape([0, 1, 2].map((i) => new THREE.Vector2(corner(i, r).x, corner(i, r).y)));
  shape.holes.push(new THREE.Path([2, 1, 0].map((i) => new THREE.Vector2(corner(i, r - thick).x, corner(i, r - thick).y))));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
};
const neonShape = frame(R * 0.97, 0.3, 0.3);
const neons = [];
for (let z = -8, i = 0; z > -LENGTH; z -= 12, i++) {
  const hot = i % 4 === 3;
  const neon = new THREE.Mesh(
    neonShape,
    new THREE.MeshBasicMaterial({ color: hot ? new THREE.Color(1.25, 1.4, 1.6) : BLUE.clone().multiplyScalar(2.4) })
  );
  neon.position.copy(bend(z));
  neon.rotation.z = twist(z);
  neons.push([neon, neon.material.color.clone()]);
  scene.add(neon);
}
const lampA = new THREE.PointLight(0x2f9dff, 210, 60, 1.6);
const lampB = new THREE.PointLight(0xbfe2ff, 34, 30, 1.7);
scene.add(lampA, lampB);

/* ---------- The robot that leads the way ---------- */
const load = (src) => new THREE.TextureLoader().loadAsync(src);
const robotMap = await load('/robot.png');
robotMap.colorSpace = THREE.SRGBColorSpace;
const robot = new THREE.Sprite(new THREE.SpriteMaterial({ map: robotMap, transparent: true, fog: false, depthTest: false }));
scene.add(robot);

/* ---------- Portrait tiles ----------
   Seen from EYE every tile covers exactly its own spot of the picture, whatever its depth.
   From anywhere else they are a loose cloud. */
const EXIT = bend(-LENGTH);
const EYE = EXIT.clone().add(V(-34, -8, -24));
const DEPTH = 58;
const picture = await new THREE.ImageLoader().loadAsync('/portrait.png');
const COLS = picture.width;
const ROWS = picture.height;
const TILE = 56 / ROWS;
const cv = new OffscreenCanvas(COLS, ROWS);
const cx = cv.getContext('2d');
cx.drawImage(picture, 0, 0);
const px = cx.getImageData(0, 0, COLS, ROWS).data;
const tiles = [];
for (let y = 0; y < ROWS; y++)
  for (let x = 0; x < COLS; x++) {
    const i = (y * COLS + x) * 4;
    if (px[i + 3] < 128) continue;
    const swirl = rnd() * Math.PI * 2;
    tiles.push({
      ray: V((x + 0.5 - COLS / 2) * TILE, (ROWS / 2 - y - 0.5) * TILE - (TALL ? 11.6 : 5.2), -DEPTH),
      depth: 0.4 + 1.35 * rnd(),
      far: V(Math.cos(swirl), Math.sin(swirl), rnd() * 2 - 1).multiplyScalar(10 + 46 * rnd() ** 1.3),
      axis: V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
      spin: (rnd() - 0.5) * 14,
      late: rnd(),
      color: new THREE.Color().setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace),
    });
  }
const tileMesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1, 1, 0.55),
  new THREE.MeshLambertMaterial({ fog: false }),
  tiles.length
);
tileMesh.frustumCulled = false;
tiles.forEach((t, i) => tileMesh.setColorAt(i, t.color));
scene.add(tileMesh);
// Once every tile is in place the real photo takes over, so the face is sharp
const photoMap = await load('/photo.png');
photoMap.colorSpace = THREE.SRGBColorSpace;
photoMap.anisotropy = 8;
const photo = new THREE.Mesh(
  new THREE.PlaneGeometry(COLS * TILE, ROWS * TILE),
  new THREE.MeshBasicMaterial({ map: photoMap, transparent: true, fog: false, depthTest: false })
);
photo.position.copy(EYE).add(V(0, -(TALL ? 11.6 : 5.2), -DEPTH));
photo.renderOrder = 5;
scene.add(photo);
const ambient = new THREE.AmbientLight(0xffffff, 0);
const key = new THREE.DirectionalLight(0xffffff, 0);
scene.add(ambient, key, key.target);

/* ---------- Dust ---------- */
{
  const at = [];
  for (let i = 0; i < 1500; i++) {
    const p = i < 500 ? bend(-rnd() * LENGTH) : EYE.clone().add(V((rnd() - 0.5) * 190, (rnd() - 0.5) * 120, -rnd() * 190 + 50));
    if (i < 500) p.add(V((rnd() - 0.5) * 9, (rnd() - 0.6) * 9, 0));
    at.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  const dot = new OffscreenCanvas(32, 32);
  const pen = dot.getContext('2d');
  pen.fillStyle = '#fff';
  pen.arc(16, 16, 15, 0, 7);
  pen.fill();
  const map = new THREE.CanvasTexture(dot);
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8fd0ff, size: 0.09, map, alphaTest: 0.5 })));
}

const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.24, 0.32, 1.02));
composer.addPass(new OutputPass());

const look = new THREE.Matrix4();
const facing = (from, to, up = V(0, 1, 0)) => new THREE.Quaternion().setFromRotationMatrix(look.lookAt(from, to, up));
const m = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const p = V(0, 0, 0);

const T = { exit: 0.52, eye: 0.78, hold: 0.85 };
const place = (t) => {
  // Along the tunnel: slow while the portal opens, then faster and faster
  const run = 0.055 * seg(t, 0, 0.14, (x) => x) + 0.945 * seg(t, 0.06, T.exit, (x) => x ** 1.25);
  const z = 7 - run * (LENGTH + 7);
  const inTunnel = bend(z);
  const swing = seg(t, T.exit - 0.035, T.eye);
  const dive = seg(t, T.hold, 1, (x) => x * x * (1.6 - 0.6 * x));

  // Out of the tunnel, around the cloud, to the one spot where it makes sense
  const mid = EXIT.clone().add(V(20, 14, -44));
  const a = inTunnel.clone().lerp(mid, swing);
  const b = mid.clone().lerp(EYE, swing);
  camera.position.copy(a.lerp(b, swing));
  camera.position.z -= dive * (DEPTH + 72);

  const roll = twist(z) * 0.62;
  const ahead = facing(inTunnel, bend(z - 14), V(-Math.sin(roll), Math.cos(roll), 0));
  const heart = EYE.clone().add(V(0, 0, -DEPTH));
  const atCloud = facing(camera.position, camera.position.z < heart.z + 6 ? camera.position.clone().add(V(0, 0, -1)) : heart);
  if (dive > 0) atCloud.identity();
  camera.quaternion.copy(ahead).slerp(atCloud, seg(t, T.exit - 0.05, T.exit + 0.12));

  lampA.position.copy(bend(z - 20));
  lampB.position.copy(bend(z - 5)).add(V(0, 2, 0));
  lampA.visible = lampB.visible = t < T.exit + 0.08;

  // Tubes dim as they pass the camera, or their glow would fog the whole picture
  for (const [neon, colour] of neons) neon.material.color.copy(colour).multiplyScalar(0.3 + 0.7 * clamp((z - neon.position.z - 4) / 16));

  // It waits until the portal is open: the portrait on the page stands right in front of the film before that
  const come = seg(t, 0.13, 0.22, (x) => 1 - (1 - x) ** 3);
  const lead = bend(z - 15 - 75 * (1 - come));
  const sway = t * 26;
  const leave = seg(t, T.exit - 0.12, T.exit + 0.02, (x) => x * x);
  robot.position.copy(lead).add(V(Math.sin(sway) * 1.7, Math.cos(sway * 0.8) * 0.5 - 2.9, -leave * 90));
  robot.material.rotation = Math.sin(sway + 0.9) * -0.35 - roll * 0.4;
  robot.scale.setScalar(4.1);
  robot.visible = t > 0.13 && t < T.exit + 0.03;

  const near = seg(t, T.exit - 0.16, T.exit + 0.02);
  tileMesh.visible = near > 0;
  ambient.intensity = 2.05 * near;
  key.intensity = 1.15 * near;
  key.position.copy(EYE).add(V(20, 30, 40));
  key.target.position.copy(heart);
  key.target.updateMatrixWorld();
  if (tileMesh.visible)
    tiles.forEach((tile, i) => {
      const calm = seg(t, T.exit - 0.06 + tile.late * 0.05, T.eye - 0.055 + tile.late * 0.05);
      const flat = seg(t, T.eye - 0.02, T.hold - 0.02);
      const burst = seg(t, T.hold - 0.005 + tile.late * 0.02, 1, (x) => 1 - (1 - x) ** 2);
      const wild = 1 - calm;
      const d = tile.depth + (1 + (tile.depth - 1) * 0.05 - tile.depth) * flat;
      p.copy(tile.ray).multiplyScalar(d);
      p.addScaledVector(tile.far, wild * 1.15);
      p.x *= 1 + burst * (1.1 + tile.late);
      p.y *= 1 + burst * (1.1 + tile.late);
      p.addScaledVector(tile.far, burst * 0.9);
      p.add(EYE);
      const room = clamp(p.distanceTo(camera.position) / 9 - 0.35);
      turn.setFromAxisAngle(tile.axis, tile.spin * (wild * (0.4 + t) + burst * 0.5));
      const size = TILE * d * (0.94 + wild * 1.7 + burst * 0.8) * room;
      tileMesh.setMatrixAt(i, m.compose(p, turn, V(size, size, size)));
    });
  photo.material.opacity = seg(t, T.eye - 0.004, T.eye + 0.024) * (1 - seg(t, T.hold - 0.004, T.hold + 0.012));
  photo.visible = photo.material.opacity > 0;
  tileMesh.instanceMatrix.needsUpdate = true;
};
const saved = document.createElement('canvas');
saved.width = +q.get('w');
saved.height = +q.get('h');
/** The moment t as a PNG. The robot is not in it, unless asked for: the player draws him on top. */
window.picture = (t, withRobot = false) => {
  place(t);
  const seen = robot.visible;
  robot.visible = seen && withRobot;
  composer.render();
  robot.visible = seen;
  const pen = saved.getContext('2d', { alpha: false });
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(renderer.domElement, 0, 0, saved.width, saved.height);
  return saved.toDataURL('image/png').split(',')[1];
};

/* ---------- What the player needs to know about the time between two frames ---------- */
const onScreen = (v) => {
  const s = v.clone().project(camera);
  return s.z < 1 && Math.abs(s.x) < 1.15 && Math.abs(s.y) < 1.15 ? [(s.x * saved.width) / 2, (-s.y * saved.height) / 2] : null;
};
const marks = [];
for (let z = 0; z > -LENGTH; z -= 6)
  for (let i = 0; i < 3; i++) marks.push([z, corner(i, R * 0.8).applyAxisAngle(V(0, 0, 1), twist(z)).add(bend(z))]);
const spot = new THREE.Matrix4();
/** Where fixed points of the scene are on the picture at t. */
const survey = (t, inTunnel) => {
  place(t);
  camera.updateMatrixWorld();
  if (inTunnel) return marks.map(([z, v]) => (camera.position.z - z > 9 && camera.position.z - z < 46 ? onScreen(v) : null));
  const list = [];
  for (let i = 0; i < tiles.length; i += 60) {
    tileMesh.getMatrixAt(i, spot);
    list.push(onScreen(new THREE.Vector3().setFromMatrixPosition(spot)));
  }
  return list;
};
/** Turn and zoom (as one complex number) and shift that carry the picture at t0 onto the one at t1. */
window.motion = (t0, t1) => {
  const inTunnel = t1 < T.exit;
  const from = survey(t0, inTunnel);
  const to = survey(t1, inTunnel);
  const pairs = from.map((a, i) => [a, to[i]]).filter(([a, b]) => a && b);
  if (pairs.length < 4) return [1, 0, 0, 0];
  const mean = (k, axis) => pairs.reduce((sum, pair) => sum + pair[k][axis], 0) / pairs.length;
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
/** The robot at t: middle, height and turn on the picture, or null while he is not there. */
window.robotAt = (t) => {
  place(t);
  camera.updateMatrixWorld();
  if (!robot.visible) return null;
  const s = robot.position.clone().project(camera);
  const depth = -robot.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const tall = (robot.scale.y / (2 * depth * Math.tan((camera.fov * Math.PI) / 360))) * saved.height;
  return [(s.x * saved.width) / 2, (-s.y * saved.height) / 2, tall, -robot.material.rotation].map((v) => +v.toFixed(3));
};
window.ready = { tiles: tiles.length };
