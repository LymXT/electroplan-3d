import { polygonArea, polygonCentroid } from '../../core/geometry';
import { Room, RoomType } from '../../types/plan';
import { formatArea } from '../../utils/format';

const ROOM_FILL: Record<RoomType, string> = {
  living: 'rgba(59, 130, 246, 0.14)',
  bedroom: 'rgba(129, 140, 248, 0.15)',
  kitchen: 'rgba(245, 158, 11, 0.14)',
  bathroom: 'rgba(6, 182, 212, 0.18)',
  hall: 'rgba(16, 185, 129, 0.13)',
  other: 'rgba(148, 163, 184, 0.13)',
};

interface RoomsLayerProps {
  rooms: Room[];
  selectedId: string | null;
  interactive: boolean;
  zoom: number;
  onSelectRoom: (id: string) => void;
}

export function RoomsLayer({
  rooms,
  selectedId,
  interactive,
  zoom,
  onSelectRoom,
}: RoomsLayerProps) {
  const titleFontSize = Math.min(0.28, Math.max(0.14, 13 / zoom));
  const areaFontSize = Math.min(0.24, Math.max(0.12, 11 / zoom));

  return (
    <g>
      {rooms.map((room) => {
        const isSelected = room.id === selectedId;
        const ptsAttr = room.polygon.map((p) => `${p.x},${p.y}`).join(' ');
        const center = polygonCentroid(room.polygon);
        const area = polygonArea(room.polygon);

        return (
          <g key={room.id}>
            <polygon
              points={ptsAttr}
              fill={ROOM_FILL[room.type] ?? ROOM_FILL.other}
              stroke={isSelected ? '#f59e0b' : 'rgba(148, 163, 184, 0.35)'}
              strokeWidth={isSelected ? 2.5 : 1}
              vectorEffect="non-scaling-stroke"
              className={interactive ? 'cursor-pointer transition-colors' : 'pointer-events-none'}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectRoom(room.id);
              }}
            />

            <g className="pointer-events-none select-none">
              <text
                x={center.x}
                y={center.y - areaFontSize * 0.45}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#e2e8f0"
                fontSize={titleFontSize}
                fontWeight={600}
              >
                {room.name}
              </text>
              <text
                x={center.x}
                y={center.y + titleFontSize * 0.75}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#94a3b8"
                fontSize={areaFontSize}
              >
                {formatArea(area)}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}
