import { PlanElement, Point, Room, Wall } from '../types/plan';

const EPS = 1e-6;

export function roundTo(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function manhattan(a: Point, b: Point): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function snapValue(value: number, step = 0.1): number {
  if (step <= 0) return value;
  const snapped = Math.round(value / step) * step;
  return roundTo(snapped, 4);
}

export function snapToGrid(p: Point, step = 0.1): Point {
  return {
    x: snapValue(p.x, step),
    y: snapValue(p.y, step),
  };
}

export function snapPoint(
  p: Point,
  vertices: Point[],
  gridStep = 0.1,
  vertexRadius = 0.15
): { point: Point; snappedToVertex: boolean } {
  let bestVertex: Point | null = null;
  let bestDist = vertexRadius;

  for (const v of vertices) {
    const d = dist(p, v);
    if (d <= bestDist) {
      bestDist = d;
      bestVertex = v;
    }
  }

  if (bestVertex) {
    return {
      point: { x: roundTo(bestVertex.x, 4), y: roundTo(bestVertex.y, 4) },
      snappedToVertex: true,
    };
  }

  return {
    point: snapToGrid(p, gridStep),
    snappedToVertex: false,
  };
}

export function polygonArea(polygon: Point[]): number {
  const n = polygon.length;
  if (n < 3) return 0;

  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const cur = polygon[i];
    const next = polygon[(i + 1) % n];
    sum += cur.x * next.y - next.x * cur.y;
  }

  return Math.abs(sum) * 0.5;
}

export function polygonCentroid(polygon: Point[]): Point {
  const n = polygon.length;
  if (n === 0) return { x: 0, y: 0 };
  if (n < 3) {
    const sx = polygon.reduce((acc, p) => acc + p.x, 0);
    const sy = polygon.reduce((acc, p) => acc + p.y, 0);
    return { x: sx / n, y: sy / n };
  }

  let signedArea2 = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < n; i += 1) {
    const p0 = polygon[i];
    const p1 = polygon[(i + 1) % n];
    const cross = p0.x * p1.y - p1.x * p0.y;
    signedArea2 += cross;
    cx += (p0.x + p1.x) * cross;
    cy += (p0.y + p1.y) * cross;
  }

  if (Math.abs(signedArea2) < EPS) {
    const sx = polygon.reduce((acc, p) => acc + p.x, 0);
    const sy = polygon.reduce((acc, p) => acc + p.y, 0);
    return { x: sx / n, y: sy / n };
  }

  const factor = 1 / (3 * signedArea2);
  return { x: cx * factor, y: cy * factor };
}

function isPointOnSegment(p: Point, a: Point, b: Point, eps = 1e-4): boolean {
  const len = dist(a, b);
  if (len < EPS) return dist(p, a) <= eps;
  const cross = Math.abs((p.y - a.y) * (b.x - a.x) - (p.x - a.x) * (b.y - a.y)) / len;
  if (cross > eps) return false;
  const dot = (p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y);
  if (dot < -eps * len) return false;
  if (dot > len * len + eps * len) return false;
  return true;
}

export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  const n = polygon.length;
  if (n < 3) return false;

  for (let i = 0; i < n; i += 1) {
    if (isPointOnSegment(point, polygon[i], polygon[(i + 1) % n])) {
      return true;
    }
  }

  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i, i += 1) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersects =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

export function projectPointOnSegment(
  p: Point,
  a: Point,
  b: Point
): { point: Point; t: number; distFromA: number; distance: number; length: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  const length = Math.sqrt(lenSq);

  if (lenSq < EPS) {
    return {
      point: { x: a.x, y: a.y },
      t: 0,
      distFromA: 0,
      distance: dist(p, a),
      length: 0,
    };
  }

  const rawT = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const t = Math.min(1, Math.max(0, rawT));
  const proj = {
    x: a.x + t * dx,
    y: a.y + t * dy,
  };

  return {
    point: proj,
    t,
    distFromA: t * length,
    distance: dist(p, proj),
    length,
  };
}

export function pointsEqual(a: Point, b: Point, eps = 0.02): boolean {
  return dist(a, b) <= eps;
}

export function wallsMatchEdge(wall: Wall, a: Point, b: Point, eps = 0.02): boolean {
  return (
    (pointsEqual(wall.a, a, eps) && pointsEqual(wall.b, b, eps)) ||
    (pointsEqual(wall.a, b, eps) && pointsEqual(wall.b, a, eps))
  );
}

export function collectWallVertices(walls: Wall[], rooms: Room[]): Point[] {
  const vertices: Point[] = [];
  const pushUnique = (pt: Point) => {
    if (!vertices.some((v) => pointsEqual(v, pt, 1e-3))) {
      vertices.push(pt);
    }
  };

  for (const w of walls) {
    pushUnique(w.a);
    pushUnique(w.b);
  }
  for (const r of rooms) {
    for (const pt of r.polygon) {
      pushUnique(pt);
    }
  }

  return vertices;
}

export function computePlanBounds(
  walls: Wall[],
  rooms: Room[],
  elements: PlanElement[]
): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  isEmpty: boolean;
} {
  const pts: Point[] = [];
  for (const w of walls) {
    pts.push(w.a, w.b);
  }
  for (const r of rooms) {
    pts.push(...r.polygon);
  }
  for (const el of elements) {
    pts.push(el.pos);
  }

  if (pts.length === 0) {
    return {
      minX: 0,
      minY: 0,
      maxX: 10,
      maxY: 8,
      width: 10,
      height: 8,
      centerX: 5,
      centerY: 4,
      isEmpty: true,
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);

  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    isEmpty: false,
  };
}
