const LONGEST = 1600;

/** Makes a picture small enough for a web page (WebP, or JPEG where the browser cannot make WebP). */
export async function shrinkImage(file: File) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LONGEST / Math.max(picture.width, picture.height));
  const [width, height] = [picture.width, picture.height].map((side) => Math.max(1, Math.round(side * scale)));
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  canvas.getContext('2d')!.drawImage(picture, 0, 0, width, height);
  picture.close();
  const make = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.84));
  let blob = await make('image/webp');
  if (blob?.type !== 'image/webp') blob = await make('image/jpeg');
  if (!blob) throw new Error('This browser could not read the picture');
  const form = new FormData();
  form.set('file', blob, 'picture');
  form.set('name', file.name);
  form.set('width', String(width));
  form.set('height', String(height));
  return form;
}
