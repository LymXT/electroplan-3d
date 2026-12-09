import { LineResult } from '../../core/calculate';
import { getLineColor } from '../results/LinesTable';

interface CablesOverlay2DProps {
  lines: LineResult[];
  showAll: boolean;
  highlightedLineId: string | null;
}

export function CablesOverlay2D({
  lines,
  showAll,
  highlightedLineId,
}: CablesOverlay2DProps) {
  if (!showAll && !highlightedLineId) return null;

  return (
    <g className="pointer-events-none">
      {lines.map((line) => {
        const isHighlighted = line.id === highlightedLineId;
        if (!showAll && !isHighlighted) return null;

        const pts2d: string[] = [];
        for (const [x, , z] of line.path3d) {
          const token = `${x},${z}`;
          if (pts2d[pts2d.length - 1] !== token) {
            pts2d.push(token);
          }
        }
        if (pts2d.length < 2) return null;

        const color = getLineColor(line);

        return (
          <polyline
            key={line.id}
            points={pts2d.join(' ')}
            fill="none"
            stroke={color}
            strokeWidth={isHighlighted ? 3.2 : 1.5}
            strokeDasharray={isHighlighted ? undefined : '5 4'}
            opacity={isHighlighted ? 0.95 : highlightedLineId ? 0.25 : 0.6}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </g>
  );
}
