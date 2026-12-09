import { useEffect, useState } from 'react';
import { Underlay } from '../../types/plan';

interface UnderlayImageProps {
  underlay?: Underlay;
}

export function UnderlayImage({ underlay }: UnderlayImageProps) {
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (!underlay?.dataUrl) {
      setNaturalSize(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setNaturalSize({
          w: img.naturalWidth || 800,
          h: img.naturalHeight || 600,
        });
      }
    };
    img.src = underlay.dataUrl;
    return () => {
      cancelled = true;
    };
  }, [underlay?.dataUrl]);

  if (!underlay || !naturalSize) return null;

  const widthMeters = naturalSize.w * underlay.scale;
  const heightMeters = naturalSize.h * underlay.scale;

  return (
    <image
      href={underlay.dataUrl}
      x={underlay.offset.x}
      y={underlay.offset.y}
      width={widthMeters}
      height={heightMeters}
      opacity={underlay.opacity}
      preserveAspectRatio="none"
      className="pointer-events-none select-none"
    />
  );
}
