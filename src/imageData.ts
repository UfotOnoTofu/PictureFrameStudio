export function imageDataUrl(value: unknown, maxMB: number, label: string): string {
  if (typeof value !== 'string') throw new Error(`Invalid ${label.toLowerCase()}.`);
  const comma = value.indexOf(','), header = value.slice(0, comma), data = value.slice(comma + 1);
  if (!/^data:image\/(?:png|jpeg|webp);base64$/.test(header) || !data.length
    || data.length > Math.ceil(maxMB * 1024 * 1024 / 3) * 4
    || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)
    || data.length / 4 * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0) > maxMB * 1024 * 1024) {
    throw new Error(`${label} must be a PNG, JPEG or WebP of at most ${maxMB} MB.`);
  }
  return value;
}
export async function decodePicture(dataUrl: string, maxMegapixels = 40) {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  if (image.naturalWidth * image.naturalHeight > maxMegapixels * 1_000_000) {
    throw new Error(`Image exceeds ${maxMegapixels} megapixels. Resize it first.`);
  }
  return image;
}
export function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the picture.'));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the picture.'));
    reader.onabort = () => reject(new Error('Picture loading was cancelled.'));
    reader.readAsDataURL(file);
  });
}
export function picturePixels(image: HTMLImageElement, longestEdge = Infinity) {
  const scale = Math.min(1, longestEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not read the artwork pixels.');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
