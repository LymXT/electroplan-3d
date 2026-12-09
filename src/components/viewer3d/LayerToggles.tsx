import { Layers } from 'lucide-react';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { LayerVisibility } from '../../types/plan';

const LAYER_ITEMS: { key: keyof LayerVisibility; label: string; dotColor?: string }[] = [
  { key: 'walls', label: uk.viewer3d.layerWalls },
  { key: 'ceiling', label: uk.viewer3d.layerCeiling },
  { key: 'lights', label: uk.viewer3d.layerLights, dotColor: '#facc15' },
  { key: 'sockets', label: uk.viewer3d.layerSockets, dotColor: '#3b82f6' },
  { key: 'power', label: uk.viewer3d.layerPower, dotColor: '#ef4444' },
  { key: 'elements', label: uk.viewer3d.layerElements },
];

export function LayerToggles() {
  const layers = usePlanStore((s) => s.layers);
  const toggleLayer = usePlanStore((s) => s.toggleLayer);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 backdrop-blur">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
        <Layers className="h-3.5 w-3.5" />
        <span>{uk.viewer3d.layersTitle}</span>
      </div>

      <div className="space-y-1.5">
        {LAYER_ITEMS.map(({ key, label, dotColor }) => {
          const active = layers[key];
          return (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1 text-xs text-slate-200 transition hover:bg-slate-800/70"
            >
              <span className="flex items-center gap-2">
                {dotColor && (
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                )}
                <span>{label}</span>
              </span>
              <input
                type="checkbox"
                checked={active}
                onChange={() => toggleLayer(key)}
                className="h-3.5 w-3.5 rounded border-slate-700 bg-slate-950 accent-amber-500"
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}
