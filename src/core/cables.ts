import {
  MIN_DROP_M,
  PANEL_ALLOWANCE_M,
  PANEL_HEIGHT_M,
  POINT_ALLOWANCE_M,
  RESERVE_FACTOR,
  ROUTE_OFFSET_FROM_CEILING_M,
} from '../config/norms';
import { PlanElement, Point } from '../types/plan';
import { manhattan, roundTo } from './geometry';
import { LineKind } from './grouping';

export interface LineCableMetrics {
  horizontalM: number;
  riserM: number;
  dropsM: number;
  verticalM: number;
  allowanceM: number;
  rawM: number;
  totalM: number;
  purchasedM: number;
}

export function computeDropM(mountHeight: number, routeHeight: number): number {
  return Math.max(Math.abs(routeHeight - mountHeight), MIN_DROP_M);
}

export function computeLineCableLength(
  panelPos: Point,
  orderedPoints: PlanElement[],
  ceilingHeight: number
): LineCableMetrics {
  const n = orderedPoints.length;
  if (n === 0) {
    return {
      horizontalM: 0,
      riserM: 0,
      dropsM: 0,
      verticalM: 0,
      allowanceM: 0,
      rawM: 0,
      totalM: 0,
      purchasedM: 0,
    };
  }

  const hr = ceilingHeight - ROUTE_OFFSET_FROM_CEILING_M;
  const hp = PANEL_HEIGHT_M;
  const riser = Math.max(0, hr - hp);

  let horizontal = 0;
  let prev = panelPos;
  let drops = 0;

  for (let i = 0; i < n; i += 1) {
    const pt = orderedPoints[i];
    horizontal += manhattan(prev, pt.pos);
    prev = pt.pos;

    const d = computeDropM(pt.mountHeight, hr);
    drops += d * (i < n - 1 ? 2 : 1);
  }

  const vertical = riser + drops;
  const allowances = PANEL_ALLOWANCE_M + n * POINT_ALLOWANCE_M;
  const raw = horizontal + vertical + allowances;
  const total = raw * (1 + RESERVE_FACTOR);
  const purchased = Math.ceil(roundTo(total, 6));

  return {
    horizontalM: roundTo(horizontal, 3),
    riserM: roundTo(riser, 3),
    dropsM: roundTo(drops, 3),
    verticalM: roundTo(vertical, 3),
    allowanceM: roundTo(allowances, 3),
    rawM: roundTo(raw, 3),
    totalM: roundTo(total, 3),
    purchasedM: purchased,
  };
}

export function sumCablesByType(
  lines: { kind: LineKind; purchasedM: number }[]
): { cableByType: Record<LineKind, number>; totalCableM: number } {
  const cableByType: Record<LineKind, number> = {
    light: 0,
    socket: 0,
    power: 0,
  };

  for (const line of lines) {
    cableByType[line.kind] += line.purchasedM;
  }

  return {
    cableByType,
    totalCableM: cableByType.light + cableByType.socket + cableByType.power,
  };
}
