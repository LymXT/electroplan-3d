import { describe, expect, it } from 'vitest';
import {
  dist,
  manhattan,
  pointInPolygon,
  polygonArea,
  polygonCentroid,
  projectPointOnSegment,
  snapPoint,
  snapToGrid,
  wallsMatchEdge,
} from '../geometry';

describe('geometry', () => {
  it('computes Euclidean and Manhattan distances accurately', () => {
    expect(dist({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5, 6);
    expect(manhattan({ x: 1.5, y: 2 }, { x: 4, y: -1.5 })).toBeCloseTo(6, 6);
  });

  it('computes polygonArea with shoelace formula', () => {
    const rect = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 5 },
      { x: 0, y: 5 },
    ];
    expect(polygonArea(rect)).toBeCloseTo(20, 6);

    const lShape = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 5 },
      { x: 0, y: 5 },
    ];
    // 4*2 + 2*3 = 14
    expect(polygonArea(lShape)).toBeCloseTo(14, 6);
    expect(polygonArea([{ x: 0, y: 0 }, { x: 1, y: 1 }])).toBe(0);
  });

  it('computes polygonCentroid properly', () => {
    const rect = [
      { x: 2, y: 4 },
      { x: 6, y: 4 },
      { x: 6, y: 8 },
      { x: 2, y: 8 },
    ];
    const c = polygonCentroid(rect);
    expect(c.x).toBeCloseTo(4, 6);
    expect(c.y).toBeCloseTo(6, 6);
  });

  it('checks pointInPolygon for interior, boundary, and exterior points', () => {
    const room = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 5 },
      { x: 0, y: 5 },
    ];
    expect(pointInPolygon({ x: 2, y: 2.5 }, room)).toBe(true);
    expect(pointInPolygon({ x: 0, y: 2 }, room)).toBe(true);
    expect(pointInPolygon({ x: 4.5, y: 2.5 }, room)).toBe(false);
    expect(pointInPolygon({ x: -0.1, y: 0 }, room)).toBe(false);
  });

  it('snaps to grid 0.1m and prioritizes existing vertices within 0.15m radius', () => {
    expect(snapToGrid({ x: 1.24, y: 3.76 }, 0.1)).toEqual({ x: 1.2, y: 3.8 });

    const vertices = [{ x: 3.0, y: 4.0 }];
    const nearVertex = snapPoint({ x: 3.09, y: 4.08 }, vertices, 0.1, 0.15);
    expect(nearVertex.snappedToVertex).toBe(true);
    expect(nearVertex.point).toEqual({ x: 3, y: 4 });

    const farFromVertex = snapPoint({ x: 3.24, y: 4.26 }, vertices, 0.1, 0.15);
    expect(farFromVertex.snappedToVertex).toBe(false);
    expect(farFromVertex.point).toEqual({ x: 3.2, y: 4.3 });
  });

  it('projects point on wall segment and detects duplicate wall edges', () => {
    const proj = projectPointOnSegment({ x: 2.3, y: 0.4 }, { x: 0, y: 0 }, { x: 5, y: 0 });
    expect(proj.point.x).toBeCloseTo(2.3, 5);
    expect(proj.point.y).toBeCloseTo(0, 5);
    expect(proj.distFromA).toBeCloseTo(2.3, 5);
    expect(proj.distance).toBeCloseTo(0.4, 5);

    const wall = { id: 'w1', a: { x: 0, y: 0 }, b: { x: 4, y: 0 }, thickness: 0.2 };
    expect(wallsMatchEdge(wall, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(true);
    expect(wallsMatchEdge(wall, { x: 4, y: 0 }, { x: 0, y: 0 })).toBe(true);
    expect(wallsMatchEdge(wall, { x: 0, y: 0 }, { x: 0, y: 4 })).toBe(false);
  });
});
