import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { LineResult } from '../../core/calculate';
import { Vec3Tuple } from '../../core/routing';
import { uk } from '../../i18n/uk';
import { LayerVisibility } from '../../types/plan';
import { formatCurrent, formatMeters } from '../../utils/format';
import { getLineColor } from '../results/LinesTable';

interface PrecomputedPath {
  points: Vec3Tuple[];
  cumLengths: number[];
  totalLen: number;
  midpoint: Vec3Tuple;
}

function precomputePolyline(pts: Vec3Tuple[]): PrecomputedPath {
  const cumLengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dy = pts[i][1] - pts[i - 1][1];
    const dz = pts[i][2] - pts[i - 1][2];
    total += Math.hypot(dx, dy, dz);
    cumLengths.push(total);
  }

  const midTarget = total * 0.5;
  const midpoint = sampleAtDistance(pts, cumLengths, midTarget);

  return {
    points: pts,
    cumLengths,
    totalLen: total,
    midpoint,
  };
}

function sampleAtDistance(
  pts: Vec3Tuple[],
  cumLengths: number[],
  targetDist: number
): Vec3Tuple {
  if (pts.length === 0) return [0, 0, 0];
  if (pts.length === 1 || targetDist <= 0) return pts[0];
  const maxLen = cumLengths[cumLengths.length - 1];
  if (targetDist >= maxLen) return pts[pts.length - 1];

  for (let i = 1; i < cumLengths.length; i += 1) {
    if (cumLengths[i] >= targetDist) {
      const segStart = cumLengths[i - 1];
      const segLen = cumLengths[i] - segStart;
      const t = segLen > 1e-6 ? (targetDist - segStart) / segLen : 0;
      const a = pts[i - 1];
      const b = pts[i];
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ];
    }
  }
  return pts[pts.length - 1];
}

function CablePulse({
  pathData,
  color,
  phaseOffset,
}: {
  pathData: PrecomputedPath;
  color: string;
  phaseOffset: number;
}) {
  const meshRef = useRef<THREE.Mesh | null>(null);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh || pathData.totalLen < 0.05) return;
    const d = (clock.getElapsedTime() * 2.4 + phaseOffset) % pathData.totalLen;
    const [x, y, z] = sampleAtDistance(pathData.points, pathData.cumLengths, d);
    mesh.position.set(x, y, z);
  });

  if (pathData.totalLen < 0.05) return null;

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.048, 12, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

interface Cables3DProps {
  lines: LineResult[];
  layers: LayerVisibility;
  pulseEnabled: boolean;
}

export function Cables3D({ lines, layers, pulseEnabled }: Cables3DProps) {
  const [hoveredLine, setHoveredLine] = useState<{
    id: string;
    pos: Vec3Tuple;
  } | null>(null);

  const preparedLines = useMemo(() => {
    return lines
      .filter((l) => l.path3d.length >= 2)
      .map((line, index) => ({
        line,
        color: getLineColor(line),
        pathData: precomputePolyline(line.path3d),
        phaseOffset: index * 1.7,
      }));
  }, [lines]);

  const isKindVisible = (kind: LineResult['kind']) => {
    if (!layers.cables) return false;
    if (kind === 'light') return layers.lights;
    if (kind === 'socket') return layers.sockets;
    return layers.power;
  };

  return (
    <group>
      {preparedLines.map(({ line, color, pathData, phaseOffset }) => {
        const visible = isKindVisible(line.kind);
        if (!visible) return null;
        const isActive = hoveredLine?.id === line.id;

        return (
          <group key={line.id}>
            <Line
              points={pathData.points}
              color={isActive ? '#ffffff' : color}
              lineWidth={isActive ? 4.2 : 2.6}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredLine({
                  id: line.id,
                  pos: [e.point.x, e.point.y + 0.15, e.point.z],
                });
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoveredLine((prev) => (prev?.id === line.id ? null : prev));
              }}
              onClick={(e) => {
                e.stopPropagation();
                setHoveredLine((prev) =>
                  prev?.id === line.id
                    ? null
                    : {
                        id: line.id,
                        pos: [e.point.x, e.point.y + 0.15, e.point.z],
                      }
                );
              }}
            />

            {pulseEnabled && (
              <CablePulse
                pathData={pathData}
                color={color}
                phaseOffset={phaseOffset}
              />
            )}

            {isActive && hoveredLine && (
              <Html distanceFactor={10} position={hoveredLine.pos} center>
                <div className="pointer-events-none min-w-[190px] rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs text-slate-100 shadow-xl">
                  <div className="flex items-center gap-1.5 font-semibold" style={{ color }}>
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span>{line.name}</span>
                  </div>
                  <div className="mt-1 space-y-0.5 text-[11px] text-slate-300">
                    <div>
                      {uk.viewer3d.tooltipCable}: {line.cableMark}
                    </div>
                    <div>
                      {uk.viewer3d.tooltipLength}:{' '}
                      <span className="font-semibold text-amber-400">
                        {formatMeters(line.purchasedM, 1)}
                      </span>
                    </div>
                    <div>
                      {uk.viewer3d.tooltipBreaker}: {line.breakerA} {uk.units.a} (
                      {formatCurrent(line.currentA)})
                    </div>
                  </div>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
