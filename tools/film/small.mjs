// render.mjs runs this for every film it makes. Next to every film it puts a small copy of all the frames ("-small.film"), about a tenth
// of the size: the player has that within a moment, and shows it wherever the large frame is not there yet.
// It also puts the picture a clip ends on at the start of that clip's file, and the flight at the end.
//
//   node tools/film/small.mjs [part of the file names]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

/** Writes a file. While somebody reads it that does not work, so it tries again. */
const save = (file, data) => {
  for (let i = 0; ; i++) {
    try {
      return writeFileSync(file, data);
    } catch (error) {
      if (i > 1200) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
};
const root = join(import.meta.dirname, '../..');
const sharp = createRequire(join(root, 'package.json'))('sharp');
const folder = join(root, 'public/film');
const [, , only = ''] = process.argv;
const TASKS = 4;

const open = (file) => {
  const data = readFileSync(join(folder, file));
  const start = 4 + data.readUInt32LE(0);
  const head = JSON.parse(data.subarray(4, start));
  const order = head.order ?? head.sizes.map((_, i) => i);
  const frames = [];
  const at = [];
  const long = [];
  let from = start;
  order.forEach((i, k) => {
    at[i] = from;
    long[i] = head.sizes[k];
    frames[i] = data.subarray(from, (from += head.sizes[k]));
  });
  return { head, frames, at, long };
};
const write = (file, head, parts) => {
  const json = Buffer.from(JSON.stringify(head));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(json.length, 0);
  save(join(folder, file), Buffer.concat([size, json, ...parts]));
};

const total = {};
async function shrink(file) {
  const { head, frames, at, long } = open(file);
  const { width, height, open: end } = head;
  const small = width > height ? 640 : 380;
  const pack = (picture) => picture.resize(small).webp({ quality: 38, effort: 5 }).toBuffer();
  const name = file.replace('.film', '-small.film');
  let parts;
  if (end === undefined) {
    parts = [];
    for (const frame of frames) parts.push(await pack(sharp(frame)));
    const { order, ...rest } = head;
    write(name, { ...rest, order, sizes: order.map((i) => parts[i].length), at, long }, order.map((i) => parts[i]));
  } else {
    parts = [];
    for (let i = 0; i <= end; i++) {
      // The last ones are only a piece of the picture that lies on top of the frame the opening ends on
      const whole = i < head.fly || i === end ? sharp(frames[i]) : sharp(await sharp(frames[end]).composite([{ input: frames[i], left: head.patch[0], top: head.patch[1] }]).png({ compressionLevel: 1 }).toBuffer());
      parts.push(await pack(whole));
    }
    const { order: _, ...rest } = head;
    write(name, { ...rest, sizes: parts.map((part) => part.length) }, parts);
    const order = [end];
    for (let i = end + 1; i < frames.length; i++) order.push(i);
    for (let i = end - 1; i >= 0; i--) order.push(i);
    write(file, { ...rest, order, sizes: order.map((i) => long[i]) }, order.map((i) => frames[i]));
  }
  const kind = (end === undefined ? 'film' : 'clip') + (width > height ? ' wide' : ' tall');
  (total[kind] ??= []).push(parts.reduce((sum, part) => sum + part.length, 0) / 1e6);
}

const files = readdirSync(folder).filter((file) => file.endsWith('.film') && !file.endsWith('-small.film') && !file.includes('-idle-') && file.includes(only));
await Promise.all(
  Array.from({ length: TASKS }, async () => {
    while (files.length) await shrink(files.shift());
  })
);
for (const [kind, sizes] of Object.entries(total)) console.log(kind, sizes.map((v) => v.toFixed(2)).join(' '), 'MB');
