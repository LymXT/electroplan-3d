import { PointerEvent as ReactPointerEvent } from 'react';
import { POWER_PRESETS } from '../../config/norms';
import { PlanElement } from '../../types/plan';

interface ElementsLayerProps {
  elements: PlanElement[];
  selectedId: string | null;
  highlightedIds?: ReadonlySet<string>;
  interactive: boolean;
  onSelectElement: (id: string) => void;
  onStartDragElement: (id: string, e: ReactPointerEvent<SVGGElement>) => void;
}

export function ElementsLayer({
  elements,
  selectedId,
  highlightedIds,
  interactive,
  onSelectElement,
  onStartDragElement,
}: ElementsLayerProps) {
  return (
    <g>
      {elements.map((el) => {
        const isSelected = el.id === selectedId;
        const isHighlighted = highlightedIds?.has(el.id) ?? false;
        const r = el.kind === 'panel' ? 0.22 : 0.17;

        return (
          <g
            key={el.id}
            transform={`translate(${el.pos.x}, ${el.pos.y})`}
            className={interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}
            onPointerDown={(e) => {
              if (!interactive || e.button !== 0) return;
              e.stopPropagation();
              onSelectElement(el.id);
              onStartDragElement(el.id, e);
            }}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectElement(el.id);
            }}
          >
            {(isSelected || isHighlighted) && (
              <circle
                cx={0}
                cy={0}
                r={r + 0.1}
                fill={isSelected ? 'rgba(245, 158, 11, 0.24)' : 'rgba(56, 189, 248, 0.24)'}
                stroke={isSelected ? '#f59e0b' : '#38bdf8'}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            )}

            {el.kind === 'panel' && (
              <g>
                <rect
                  x={-0.22}
                  y={-0.18}
                  width={0.44}
                  height={0.36}
                  rx={0.05}
                  fill="#1e293b"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
                <polygon points="0.03,-0.12 -0.08,0.02 0.01,0.02 -0.03,0.13 0.09,-0.02 0,-0.02" fill="#fbbf24" />
              </g>
            )}

            {el.kind === 'light' && (
              <g>
                <circle
                  cx={0}
                  cy={0}
                  r={0.17}
                  fill="rgba(250, 204, 21, 0.2)"
                  stroke="#facc15"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={-0.11}
                  y1={-0.11}
                  x2={0.11}
                  y2={0.11}
                  stroke="#fef08a"
                  strokeWidth={1.8}
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={0.11}
                  y1={-0.11}
                  x2={-0.11}
                  y2={0.11}
                  stroke="#fef08a"
                  strokeWidth={1.8}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}

            {el.kind === 'switch' && (
              <g>
                <circle
                  cx={0}
                  cy={0}
                  r={0.14}
                  fill="#0f172a"
                  stroke="#eab308"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={0}
                  y1={0}
                  x2={0.13}
                  y2={-0.15}
                  stroke="#fde047"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={0.13}
                  y1={-0.15}
                  x2={0.19}
                  y2={-0.1}
                  stroke="#fde047"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}

            {el.kind === 'socket' && (
              <g>
                <circle
                  cx={0}
                  cy={0}
                  r={0.15}
                  fill="rgba(59, 130, 246, 0.22)"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={-0.05} cy={0} r={0.028} fill="#93c5fd" />
                <circle cx={0.05} cy={0} r={0.028} fill="#93c5fd" />
              </g>
            )}

            {el.kind === 'power' && (
              <g>
                <rect
                  x={-0.18}
                  y={-0.18}
                  width={0.36}
                  height={0.36}
                  rx={0.08}
                  fill="rgba(239, 68, 68, 0.24)"
                  stroke="#ef4444"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={0} cy={0} r={0.07} fill="#fca5a5" />
                <text
                  x={0}
                  y={0.32}
                  textAnchor="middle"
                  fill="#fca5a5"
                  fontSize={0.13}
                  fontWeight={600}
                  className="pointer-events-none select-none"
                >
                  {el.label || (el.preset ? POWER_PRESETS[el.preset].label : '')}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
