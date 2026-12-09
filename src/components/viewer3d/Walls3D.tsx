import { useMemo } from 'react';
import { dist } from '../../core/geometry';
import { Opening, Wall } from '../../types/plan';

interface WallPiece {
  key: string;
  cx: number;
  cy: number;
  width: number;
  height: number;
  thickness: number;
  kind: 'wall' | 'glass' | 'doorLeaf';
}

interface SlicedWall {
  id: string;
  ax: number;
  az: number;
  rotationY: number;
  pieces: WallPiece[];
}

function sliceSingleWall(
  wall: Wall,
  wallOpenings: Opening[],
  ceilingHeight: number
): SlicedWall | null {
  const len = dist(wall.a, wall.b);
  if (len < 0.02) return null;

  const angle = Math.atan2(wall.b.y - wall.a.y, wall.b.x - wall.a.x);
  const t = wall.thickness;
  const H = ceilingHeight;

  const sorted = wallOpenings
    .slice()
    .sort((a, b) => a.offset - b.offset)
    .map((op) => {
      const s0 = Math.max(0, Math.min(len, op.offset));
      const s1 = Math.max(s0, Math.min(len, op.offset + op.width));
      return { ...op, s0, s1 };
    })
    .filter((op) => op.s1 - op.s0 > 0.03);

  const pieces: WallPiece[] = [];
  let cursor = -t / 2;
  const endLimit = len + t / 2;

  for (const op of sorted) {
    const start = Math.max(cursor, op.s0);
    const end = Math.max(start, op.s1);

    if (start - cursor > 0.01) {
      pieces.push({
        key: `${wall.id}-seg-${cursor.toFixed(3)}`,
        cx: (cursor + start) / 2,
        cy: H / 2,
        width: start - cursor,
        height: H,
        thickness: t,
        kind: 'wall',
      });
    }

    if (end - start > 0.02) {
      const sillTop = Math.max(0, Math.min(H, op.sill));
      const openTop = Math.max(sillTop, Math.min(H, op.sill + op.height));

      if (sillTop > 0.01) {
        pieces.push({
          key: `${wall.id}-${op.id}-sill`,
          cx: (start + end) / 2,
          cy: sillTop / 2,
          width: end - start,
          height: sillTop,
          thickness: t,
          kind: 'wall',
        });
      }

      if (H - openTop > 0.01) {
        pieces.push({
          key: `${wall.id}-${op.id}-lintel`,
          cx: (start + end) / 2,
          cy: openTop + (H - openTop) / 2,
          width: end - start,
          height: H - openTop,
          thickness: t,
          kind: 'wall',
        });
      }

      if (op.kind === 'window' && openTop - sillTop > 0.05) {
        pieces.push({
          key: `${wall.id}-${op.id}-glass`,
          cx: (start + end) / 2,
          cy: sillTop + (openTop - sillTop) / 2,
          width: end - start,
          height: openTop - sillTop,
          thickness: 0.025,
          kind: 'glass',
        });
      }

      if (op.kind === 'door' && openTop - sillTop > 0.1) {
        pieces.push({
          key: `${wall.id}-${op.id}-frame`,
          cx: (start + end) / 2,
          cy: openTop - 0.02,
          width: end - start,
          height: 0.04,
          thickness: t * 1.04,
          kind: 'doorLeaf',
        });
      }
    }

    cursor = Math.max(cursor, end);
  }

  if (endLimit - cursor > 0.01) {
    pieces.push({
      key: `${wall.id}-tail`,
      cx: (cursor + endLimit) / 2,
      cy: H / 2,
      width: endLimit - cursor,
      height: H,
      thickness: t,
      kind: 'wall',
    });
  }

  return {
    id: wall.id,
    ax: wall.a.x,
    az: wall.a.y,
    rotationY: -angle,
    pieces,
  };
}

interface Walls3DProps {
  walls: Wall[];
  openings: Opening[];
  ceilingHeight: number;
  visible: boolean;
}

export function Walls3D({ walls, openings, ceilingHeight, visible }: Walls3DProps) {
  const slicedWalls = useMemo(() => {
    const openingsByWall = new Map<string, Opening[]>();
    for (const op of openings) {
      const arr = openingsByWall.get(op.wallId) ?? [];
      arr.push(op);
      openingsByWall.set(op.wallId, arr);
    }

    const res: SlicedWall[] = [];
    for (const wall of walls) {
      const sliced = sliceSingleWall(
        wall,
        openingsByWall.get(wall.id) ?? [],
        ceilingHeight
      );
      if (sliced) res.push(sliced);
    }
    return res;
  }, [walls, openings, ceilingHeight]);

  return (
    <group visible={visible}>
      {slicedWalls.map((sw) => (
        <group key={sw.id} position={[sw.ax, 0, sw.az]} rotation={[0, sw.rotationY, 0]}>
          {sw.pieces.map((p) => (
            <mesh
              key={p.key}
              position={[p.cx, p.cy, 0]}
              castShadow={p.kind === 'wall'}
              receiveShadow={p.kind === 'wall'}
            >
              <boxGeometry args={[p.width, p.height, p.thickness]} />
              {p.kind === 'wall' && (
                <meshStandardMaterial color="#334155" roughness={0.82} metalness={0.05} />
              )}
              {p.kind === 'glass' && (
                <meshStandardMaterial
                  color="#7dd3fc"
                  transparent
                  opacity={0.28}
                  roughness={0.15}
                  metalness={0.2}
                />
              )}
              {p.kind === 'doorLeaf' && (
                <meshStandardMaterial color="#b45309" roughness={0.6} />
              )}
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
