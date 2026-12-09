interface GridLayerProps {
  zoom: number;
}

export function GridLayer({ zoom }: GridLayerProps) {
  const showSubGrid = zoom >= 36;

  return (
    <g className="pointer-events-none">
      <defs>
        <pattern id="ep-subgrid-01" width={0.1} height={0.1} patternUnits="userSpaceOnUse">
          <path
            d="M 0.1 0 L 0 0 0 0.1"
            fill="none"
            stroke="rgba(148, 163, 184, 0.08)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        </pattern>
        <pattern id="ep-grid-05" width={0.5} height={0.5} patternUnits="userSpaceOnUse">
          {showSubGrid && <rect width={0.5} height={0.5} fill="url(#ep-subgrid-01)" />}
          <path
            d="M 0.5 0 L 0 0 0 0.5"
            fill="none"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        </pattern>
      </defs>

      <rect x={-100} y={-100} width={250} height={250} fill="url(#ep-grid-05)" />

      <line
        x1={-100}
        y1={0}
        x2={150}
        y2={0}
        stroke="rgba(59, 130, 246, 0.25)"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={0}
        y1={-100}
        x2={0}
        y2={150}
        stroke="rgba(59, 130, 246, 0.25)"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}
