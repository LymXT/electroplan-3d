import { dist } from '../../core/geometry';
import { Opening, Wall } from '../../types/plan';

interface OpeningPreview {
  wallId: string;
  kind: 'door' | 'window';
  offset: number;
  width: number;
}

interface WallsLayerProps {
  walls: Wall[];
  openings: Opening[];
  selectedId: string | null;
  interactive: boolean;
  previewOpening?: OpeningPreview | null;
  onSelectWall: (id: string) => void;
  onSelectOpening: (id: string) => void;
}

function renderOpeningGeometry(
  wall: Wall,
  kind: 'door' | 'window',
  offset: number,
  width: number,
  isSelected: boolean,
  isPreview: boolean
) {
  const len = dist(wall.a, wall.b);
  if (len < 1e-4) return null;
  const ux = (wall.b.x - wall.a.x) / len;
  const uy = (wall.b.y - wall.a.y) / len;
  const nx = -uy;
  const ny = ux;

  const startX = wall.a.x + ux * offset;
  const startY = wall.a.y + uy * offset;
  const endX = wall.a.x + ux * (offset + width);
  const endY = wall.a.y + uy * (offset + width);

  const halfT = wall.thickness * 0.56;
  const angleDeg = (Math.atan2(uy, ux) * 180) / Math.PI;

  return (
    <g opacity={isPreview ? 0.65 : 1}>
      <line
        x1={startX}
        y1={startY}
        x2={endX}
        y2={endY}
        stroke="#0f172a"
        strokeWidth={wall.thickness * 1.12}
        strokeLinecap="butt"
      />

      {kind === 'door' ? (
        <g transform={`translate(${startX}, ${startY}) rotate(${angleDeg})`}>
          <line
            x1={0}
            y1={0}
            x2={0}
            y2={width}
            stroke={isSelected ? '#fbbf24' : '#f59e0b'}
            strokeWidth={0.045}
            strokeLinecap="round"
          />
          <path
            d={`M 0 ${width} A ${width} ${width} 0 0 0 ${width} 0`}
            fill="rgba(245, 158, 11, 0.08)"
            stroke={isSelected ? '#fbbf24' : 'rgba(245, 158, 11, 0.7)'}
            strokeWidth={1.2}
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ) : (
        <g>
          <line
            x1={startX + nx * halfT}
            y1={startY + ny * halfT}
            x2={endX + nx * halfT}
            y2={endY + ny * halfT}
            stroke={isSelected ? '#fbbf24' : '#38bdf8'}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={startX - nx * halfT}
            y1={startY - ny * halfT}
            x2={endX - nx * halfT}
            y2={endY - ny * halfT}
            stroke={isSelected ? '#fbbf24' : '#38bdf8'}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={startX}
            y1={startY}
            x2={endX}
            y2={endY}
            stroke={isSelected ? '#fde68a' : '#7dd3fc'}
            strokeWidth={1.2}
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )}
    </g>
  );
}

export function WallsLayer({
  walls,
  openings,
  selectedId,
  interactive,
  previewOpening,
  onSelectWall,
  onSelectOpening,
}: WallsLayerProps) {
  const wallMap = new Map(walls.map((w) => [w.id, w]));

  return (
    <g>
      {walls.map((wall) => {
        const isSelected = wall.id === selectedId;
        return (
          <g key={wall.id}>
            {isSelected && (
              <line
                x1={wall.a.x}
                y1={wall.a.y}
                x2={wall.b.x}
                y2={wall.b.y}
                stroke="#f59e0b"
                strokeWidth={wall.thickness + 0.08}
                strokeLinecap="square"
                opacity={0.55}
              />
            )}
            <line
              x1={wall.a.x}
              y1={wall.a.y}
              x2={wall.b.x}
              y2={wall.b.y}
              stroke={isSelected ? '#fde68a' : '#cbd5e1'}
              strokeWidth={wall.thickness}
              strokeLinecap="square"
              className={interactive ? 'cursor-pointer' : 'pointer-events-none'}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectWall(wall.id);
              }}
            />
          </g>
        );
      })}

      {openings.map((opening) => {
        const wall = wallMap.get(opening.wallId);
        if (!wall) return null;
        const isSelected = opening.id === selectedId;
        const len = dist(wall.a, wall.b);
        if (len < 1e-4) return null;
        const ux = (wall.b.x - wall.a.x) / len;
        const uy = (wall.b.y - wall.a.y) / len;
        const startX = wall.a.x + ux * opening.offset;
        const startY = wall.a.y + uy * opening.offset;
        const endX = wall.a.x + ux * (opening.offset + opening.width);
        const endY = wall.a.y + uy * (opening.offset + opening.width);

        return (
          <g
            key={opening.id}
            className={interactive ? 'cursor-pointer' : 'pointer-events-none'}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectOpening(opening.id);
            }}
          >
            {renderOpeningGeometry(
              wall,
              opening.kind,
              opening.offset,
              opening.width,
              isSelected,
              false
            )}
            <line
              x1={startX}
              y1={startY}
              x2={endX}
              y2={endY}
              stroke="transparent"
              strokeWidth={Math.max(0.32, wall.thickness * 1.6)}
            />
          </g>
        );
      })}

      {previewOpening && wallMap.has(previewOpening.wallId) && (
        <g className="pointer-events-none">
          {renderOpeningGeometry(
            wallMap.get(previewOpening.wallId)!,
            previewOpening.kind,
            previewOpening.offset,
            previewOpening.width,
            false,
            true
          )}
        </g>
      )}
    </g>
  );
}
