import { PANEL_HEIGHT_M, ROUTE_OFFSET_FROM_CEILING_M } from '../config/norms';
import { PlanElement, Point } from '../types/plan';
import { manhattan, roundTo } from './geometry';

export type Vec3Tuple = [number, number, number];

export function orderPointsNearestNeighbor(
  startPos: Point,
  points: PlanElement[]
): PlanElement[] {
  const order: PlanElement[] = [];
  let cur: Point = startPos;
  const remaining = points.slice().sort((a, b) => a.id.localeCompare(b.id));

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = manhattan(cur, remaining[0].pos);

    for (let i = 1; i < remaining.length; i += 1) {
      const d = manhattan(cur, remaining[i].pos);
      if (
        d < bestDist - 1e-9 ||
        (Math.abs(d - bestDist) <= 1e-9 &&
          remaining[i].id.localeCompare(remaining[bestIdx].id) < 0)
      ) {
        bestDist = d;
        bestIdx = i;
      }
    }

    const [next] = remaining.splice(bestIdx, 1);
    order.push(next);
    cur = next.pos;
  }

  return order;
}

function pushDistinctVec3(path: Vec3Tuple[], next: Vec3Tuple): void {
  const normalized: Vec3Tuple = [
    roundTo(next[0], 4),
    roundTo(next[1], 4),
    roundTo(next[2], 4),
  ];
  const last = path[path.length - 1];
  if (
    last &&
    Math.abs(last[0] - normalized[0]) < 1e-5 &&
    Math.abs(last[1] - normalized[1]) < 1e-5 &&
    Math.abs(last[2] - normalized[2]) < 1e-5
  ) {
    return;
  }
  path.push(normalized);
}

export function buildPath3d(
  panelPos: Point,
  orderedPoints: PlanElement[],
  ceilingHeight: number
): Vec3Tuple[] {
  const hp = PANEL_HEIGHT_M;
  const hr = ceilingHeight - ROUTE_OFFSET_FROM_CEILING_M;

  const path: Vec3Tuple[] = [];
  pushDistinctVec3(path, [panelPos.x, hp, panelPos.y]);
  pushDistinctVec3(path, [panelPos.x, hr, panelPos.y]);

  let prev = panelPos;
  for (let i = 0; i < orderedPoints.length; i += 1) {
    const p = orderedPoints[i];
    pushDistinctVec3(path, [p.pos.x, hr, prev.y]);
    pushDistinctVec3(path, [p.pos.x, hr, p.pos.y]);
    pushDistinctVec3(path, [p.pos.x, p.mountHeight, p.pos.y]);
    if (i < orderedPoints.length - 1) {
      pushDistinctVec3(path, [p.pos.x, hr, p.pos.y]);
    }
    prev = p.pos;
  }

  return path;
}
