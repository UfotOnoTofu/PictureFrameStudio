export interface Hsv { h: number; s: number; v: number }

export function artworkPixel(u: number, v: number, imageWidth: number, imageHeight: number,
  surfaceWidth: number, surfaceHeight: number): { x: number; y: number } {
  if (![u, v, imageWidth, imageHeight, surfaceWidth, surfaceHeight].every(Number.isFinite)
    || u < 0 || u > 1 || v < 0 || v > 1 || Math.min(imageWidth, imageHeight, surfaceWidth, surfaceHeight) <= 0) {
    throw new Error('Invalid artwork sampling coordinates.');
  }
  const scale = Math.min(surfaceWidth / imageWidth, surfaceHeight / imageHeight);
  const x = (u * surfaceWidth - (surfaceWidth - imageWidth * scale) / 2) / scale;
  const y = ((1 - v) * surfaceHeight - (surfaceHeight - imageHeight * scale) / 2) / scale;
  if (x < -1e-7 || y < -1e-7 || x > imageWidth + 1e-7 || y > imageHeight + 1e-7) {
    throw new Error('That spot is padding, not artwork. Click inside the actual image.');
  }
  return { x: Math.max(0, Math.min(imageWidth - 1, Math.floor(x))),
    y: Math.max(0, Math.min(imageHeight - 1, Math.floor(y))) };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const channel = (offset: number) => {
    const k = (offset + h / 60) % 6;
    return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))))
      .toString(16).padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b), min = Math.min(r, g, b), delta = v - min;
  const sector = delta === 0 ? 0
    : v === r ? (g - b) / delta : v === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return { h: (sector * 60 + 360) % 360, s: v === 0 ? 0 : delta / v, v };
}
