import { area, innerFrameLayouts, validateLumber } from './profile';
import type { Design, LumberDimensions, MoldingPiece } from './profile';
import type { MultiPolygon } from 'polygon-clipping';

export function lumberCutaway(lumber: LumberDimensions,
  molding: Pick<Design, 'stockWidth' | 'stockThickness'>, profile: MultiPolygon) {
  validateLumber(lumber);
  const widthTrim = lumber.width - molding.stockWidth;
  const backTrim = lumber.thickness - molding.stockThickness;
  const errors: string[] = [];
  if (widthTrim < 0) errors.push(`Lumber is ${(-widthTrim).toFixed(3)} in too narrow.`);
  if (backTrim < 0) errors.push(`Lumber is ${(-backTrim).toFixed(3)} in too thin.`);
  const fits = errors.length === 0;
  const remainingArea = area(profile);
  return { fits, errors, widthTrim, backTrim, remainingArea,
    machiningArea: molding.stockWidth * molding.stockThickness - remainingArea,
    removedArea: fits ? lumber.width * lumber.thickness - remainingArea : null };
}
export function frameRailLengths(design: Design, frameId: string) {
  const layout = frameId === 'outer' ? undefined : innerFrameLayouts(design).find(layer => layer.frame.id === frameId);
  if (frameId !== 'outer' && !layout) throw new Error('Select a wooden frame for leg lengths.');
  const width = layout?.outerWidth ?? design.openingWidth + 2 * design.stockWidth;
  const height = layout?.outerHeight ?? design.openingHeight + 2 * design.stockWidth;
  const openingWidth = layout?.openingWidth ?? design.openingWidth;
  const openingHeight = layout?.openingHeight ?? design.openingHeight;
  return [
    { leg: 'Top', longPoint: width, shortPoint: openingWidth },
    { leg: 'Bottom', longPoint: width, shortPoint: openingWidth },
    { leg: 'Left', longPoint: height, shortPoint: openingHeight },
    { leg: 'Right', longPoint: height, shortPoint: openingHeight },
  ];
}
export function pieceRailLengths(design: Design, frameId: string, piece: MoldingPiece) {
  return frameRailLengths(design, frameId).map(leg => ({ leg: leg.leg,
    longPoint: leg.longPoint - 2 * piece.offsetX,
    shortPoint: leg.longPoint - 2 * (piece.offsetX + piece.stockWidth),
    startingBlank: leg.longPoint }));
}
export function rotateCutaway(piece: Pick<MoldingPiece, 'stockWidth' | 'stockThickness' | 'profile'>) {
  return { stockWidth: piece.stockThickness, stockThickness: piece.stockWidth,
    profile: piece.profile.map(polygon => polygon.map(ring => ring.map(([x, y]): [number, number] =>
      [piece.stockThickness - y, x]))) };
}
export function sharedLumberCutaway(lumber: LumberDimensions, upright: MoldingPiece, support: MoldingPiece) {
  validateLumber(lumber);
  const cross = rotateCutaway(support), kerf = lumber.kerf ?? 0.125;
  const candidates = [{ x: upright.stockWidth + kerf, y: 0 }, { x: 0, y: upright.stockThickness + kerf }]
    .map(offset => ({ ...offset, width: Math.max(upright.stockWidth, offset.x + cross.stockWidth),
      thickness: Math.max(upright.stockThickness, offset.y + cross.stockThickness) }))
    .filter(plan => plan.width <= lumber.width && plan.thickness <= lumber.thickness)
    .sort((a, b) => a.width * a.thickness - b.width * b.thickness);
  const plan = candidates[0];
  if (!plan) return null;
  const shifted: MultiPolygon = cross.profile.map(polygon => polygon.map(ring => ring.map(([x, y]): [number, number] =>
    [x + plan.x, y + plan.y])));
  const profile = [...upright.profile, ...shifted];
  return { ...plan, profile, kerf, removedArea: lumber.width * lumber.thickness - area(profile) };
}
