import type * as OpenCv from '@techstark/opencv-js';

export interface ImagePoint { x: number; y: number }
export type ImageCorners = [ImagePoint, ImagePoint, ImagePoint, ImagePoint];
let vision: Promise<{ cv: typeof OpenCv }> | undefined;
export function loadVision() {
  vision ??= (async () => {
    const cv = await (await import('@techstark/opencv-js')).default;
    if (!cv.Mat) await new Promise<void>(resolve => { cv.onRuntimeInitialized = resolve; });
    return { cv };
  })();
  return vision;
}
export function parseCorners(value: unknown): ImageCorners {
  if (!Array.isArray(value) || value.length !== 4) throw new Error('Select four artwork corners: top-left, top-right, bottom-right, bottom-left.');
  const points = value.map((point: unknown): ImagePoint => {
    if (!point || typeof point !== 'object' || !('x' in point) || !('y' in point)
      || typeof point.x !== 'number' || typeof point.y !== 'number'
      || !Number.isFinite(point.x) || !Number.isFinite(point.y)
      || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) {
      throw new Error('Artwork corners must be finite positions within the original image.');
    }
    return { x: point.x, y: point.y };
  });
  const corners: ImageCorners = [points[0], points[1], points[2], points[3]];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4], c = corners[(i + 2) % 4];
    if ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) <= 0.000001) {
      throw new Error('Corners must form a noncrossing rectangle outline in clockwise order, starting at top-left.');
    }
  }
  return corners;
}
export function correctionSize(width: number, height: number, longestEdge: number) {
  if (![width, height, longestEdge].every(n => Number.isFinite(n) && n > 0)) throw new Error('Define positive artwork width and height before correcting perspective.');
  const ratio = width / height, edge = Math.min(2048, Math.max(1, Math.round(longestEdge)));
  if (ratio > edge || ratio < 1 / edge) throw new Error('Artwork aspect ratio is too extreme for the correction resolution.');
  const size = { width: Math.round(ratio >= 1 ? edge : edge * ratio),
    height: Math.round(ratio >= 1 ? edge / ratio : edge) };
  if (size.width < 2 || size.height < 2) throw new Error('The corrected image must have at least two pixels on each side.');
  return size;
}
export async function detectArtworkCorners(image: ImageData): Promise<ImageCorners | null> {
  if (image.width < 4 || image.height < 4) return null;
  const { cv } = await loadVision();
  const source = cv.matFromImageData(image), gray = new cv.Mat(), edges = new cv.Mat();
  const contours = new cv.MatVector(), hierarchy = new cv.Mat(), kernel = cv.Mat.ones(3, 3, cv.CV_8U);
  let best: ImageCorners | null = null, bestArea = image.width * image.height * 0.1;
  try {
    cv.cvtColor(source, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);
    cv.Canny(gray, edges, 50, 150);
    cv.dilate(edges, edges, kernel);
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    for (let i = 0; i < contours.size(); i++) {
      const contour = contours.get(i), approx = new cv.Mat();
      try {
        cv.approxPolyDP(contour, approx, 0.02 * cv.arcLength(contour, true), true);
        const size = Math.abs(cv.contourArea(approx));
        if (approx.rows !== 4 || !cv.isContourConvex(approx) || size <= bestArea
          || size >= image.width * image.height * 0.98) continue;
        const points = Array.from({ length: 4 }, (_, j) => ({ x: approx.data32S[2 * j] / (image.width - 1),
          y: approx.data32S[2 * j + 1] / (image.height - 1) }));
        const center = points.reduce((sum, p) => ({ x: sum.x + p.x / 4, y: sum.y + p.y / 4 }), { x: 0, y: 0 });
        points.sort((a, b) => Math.atan2(a.y - center.y, a.x - center.x) - Math.atan2(b.y - center.y, b.x - center.x));
        const start = points.reduce((index, p, j) => p.x + p.y < points[index].x + points[index].y ? j : index, 0);
        best = parseCorners([...points.slice(start), ...points.slice(0, start)]);
        bestArea = size;
      } finally { contour.delete(); approx.delete(); }
    }
    return best;
  } finally { source.delete(); gray.delete(); edges.delete(); contours.delete(); hierarchy.delete(); kernel.delete(); }
}
export async function rectifyPixels(image: ImageData, corners: ImageCorners, width: number, height: number): Promise<ImageData> {
  if (image.width < 2 || image.height < 2) throw new Error('The original image is too small for perspective correction.');
  const valid = parseCorners(corners), size = correctionSize(width, height, Math.max(image.width, image.height));
  const { cv } = await loadVision();
  const source = cv.matFromImageData(image), result = new cv.Mat();
  const from = cv.matFromArray(4, 1, cv.CV_32FC2, valid.flatMap(p => [p.x * (image.width - 1), p.y * (image.height - 1)]));
  const to = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, size.width - 1, 0, size.width - 1, size.height - 1, 0, size.height - 1]);
  const transform = cv.getPerspectiveTransform(from, to);
  try {
    cv.warpPerspective(source, result, transform, new cv.Size(size.width, size.height), cv.INTER_LINEAR, cv.BORDER_REPLICATE);
    return new ImageData(new Uint8ClampedArray(result.data), size.width, size.height);
  } finally { source.delete(); result.delete(); from.delete(); to.delete(); transform.delete(); }
}
