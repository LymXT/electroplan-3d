import { Html } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { LIGHT_POWER_W, PANEL_HEIGHT_M, POWER_PRESETS, SOCKET_POWER_W } from '../../config/norms';
import { LineResult } from '../../core/calculate';
import { uk } from '../../i18n/uk';
import { PlanElement, PowerPreset } from '../../types/plan';
import { formatMeters, formatPower } from '../../utils/format';

const POWER_COLORS: Record<PowerPreset, string> = {
  stove: '#ef4444',
  washer: '#f97316',
  boiler: '#ec4899',
  ac: '#38bdf8',
  dishwasher: '#fb7185',
};

interface Elements3DProps {
  elements: PlanElement[];
  lines: LineResult[];
  ceilingHeight: number;
  visible: boolean;
}

export function Elements3D({
  elements,
  lines,
  ceilingHeight,
  visible,
}: Elements3DProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const lineByElementId = useMemo(() => {
    const map = new Map<string, LineResult>();
    for (const line of lines) {
      for (const ptId of line.points) {
        map.set(ptId, line);
      }
    }
    return map;
  }, [lines]);

  const pointLightIds = useMemo(() => {
    const lights = elements.filter((el) => el.kind === 'light').slice(0, 6);
    return new Set(lights.map((l) => l.id));
  }, [elements]);

  return (
    <group visible={visible}>
      {elements.map((el) => {
        const y =
          el.kind === 'light'
            ? ceilingHeight - 0.04
            : el.kind === 'panel'
            ? PANEL_HEIGHT_M
            : el.mountHeight;

        const isHovered = activeId === el.id;
        const ownerLine = lineByElementId.get(el.id);

        const title =
          el.label ||
          (el.kind === 'power' && el.preset
            ? POWER_PRESETS[el.preset].label
            : uk.elementKinds[el.kind]);

        const powerW =
          el.kind === 'power'
            ? el.powerW ?? POWER_PRESETS[el.preset ?? 'stove'].powerW
            : el.kind === 'socket'
            ? el.powerW ?? SOCKET_POWER_W
            : el.kind === 'light'
            ? el.powerW ?? LIGHT_POWER_W
            : 0;

        return (
          <group
            key={el.id}
            position={[el.pos.x, y, el.pos.y]}
            onPointerOver={(e) => {
              if (!visible) return;
              e.stopPropagation();
              setActiveId(el.id);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setActiveId((prev) => (prev === el.id ? null : prev));
            }}
            onClick={(e) => {
              if (!visible) return;
              e.stopPropagation();
              setActiveId((prev) => (prev === el.id ? null : el.id));
            }}
          >
            {el.kind === 'panel' && (
              <group>
                <mesh castShadow>
                  <boxGeometry args={[0.42, 0.52, 0.16]} />
                  <meshStandardMaterial
                    color={isHovered ? '#fbbf24' : '#f59e0b'}
                    roughness={0.35}
                    metalness={0.4}
                  />
                </mesh>
                <mesh position={[0, 0, 0.085]}>
                  <boxGeometry args={[0.34, 0.42, 0.01]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.5} />
                </mesh>
              </group>
            )}

            {el.kind === 'light' && (
              <group>
                <mesh>
                  <cylinderGeometry args={[0.16, 0.18, 0.06, 20]} />
                  <meshStandardMaterial
                    color="#fef08a"
                    emissive="#facc15"
                    emissiveIntensity={isHovered ? 1.4 : 0.9}
                  />
                </mesh>
                {pointLightIds.has(el.id) && (
                  <pointLight
                    position={[0, -0.15, 0]}
                    intensity={0.85}
                    distance={6}
                    color="#fef3c7"
                  />
                )}
              </group>
            )}

            {el.kind === 'switch' && (
              <mesh castShadow>
                <boxGeometry args={[0.12, 0.12, 0.08]} />
                <meshStandardMaterial
                  color={isHovered ? '#fde047' : '#eab308'}
                  roughness={0.4}
                />
              </mesh>
            )}

            {el.kind === 'socket' && (
              <mesh castShadow>
                <boxGeometry args={[0.13, 0.13, 0.09]} />
                <meshStandardMaterial
                  color={isHovered ? '#60a5fa' : '#3b82f6'}
                  roughness={0.4}
                />
              </mesh>
            )}

            {el.kind === 'power' && (
              <mesh castShadow>
                <boxGeometry args={[0.24, 0.24, 0.18]} />
                <meshStandardMaterial
                  color={
                    isHovered
                      ? '#fca5a5'
                      : POWER_COLORS[el.preset ?? 'stove']
                  }
                  roughness={0.35}
                  metalness={0.2}
                />
              </mesh>
            )}

            {isHovered && visible && (
              <Html distanceFactor={10} position={[0, 0.28, 0]} center>
                <div className="pointer-events-none min-w-[185px] rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs text-slate-100 shadow-xl">
                  <div className="font-semibold text-amber-400">{title}</div>
                  <div className="mt-1 space-y-0.5 text-[11px] text-slate-300">
                    <div>
                      {uk.viewer3d.tooltipHeight}: {formatMeters(y)}
                    </div>
                    {powerW > 0 && (
                      <div>
                        {uk.viewer3d.tooltipPower}: {formatPower(powerW)}
                      </div>
                    )}
                    {ownerLine && (
                      <>
                        <div className="border-t border-slate-800 pt-1 font-medium text-sky-300">
                          {ownerLine.name}
                        </div>
                        <div>
                          {uk.viewer3d.tooltipCable}: {ownerLine.cableMark}
                        </div>
                        <div>
                          {uk.viewer3d.tooltipLength}: {formatMeters(ownerLine.purchasedM, 1)}
                        </div>
                        <div>
                          {uk.viewer3d.tooltipBreaker}: {ownerLine.breakerA} {uk.units.a}
                        </div>
                      </>
                    )}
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
