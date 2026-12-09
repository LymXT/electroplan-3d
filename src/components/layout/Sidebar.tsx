import { ImagePlus, Move, Ruler, Trash2 } from 'lucide-react';
import { ChangeEvent, ReactNode, useRef } from 'react';
import { LIGHT_POWER_W, POWER_PRESETS, SOCKET_POWER_W } from '../../config/norms';
import { dist, polygonArea } from '../../core/geometry';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { PowerPreset, RoomType } from '../../types/plan';
import { formatArea } from '../../utils/format';
import { Button } from '../common/Button';
import { NumberField } from '../common/NumberField';

const ROOM_TYPES: RoomType[] = ['living', 'bedroom', 'kitchen', 'bathroom', 'hall', 'other'];
const POWER_PRESET_KEYS: PowerPreset[] = ['stove', 'washer', 'boiler', 'ac', 'dishwasher'];

interface SidebarProps {
  resultsSlot?: ReactNode;
}

export function Sidebar({ resultsSlot }: SidebarProps) {
  const plan = usePlanStore((s) => s.plan);
  const selectedId = usePlanStore((s) => s.selectedId);
  const setTool = usePlanStore((s) => s.setTool);
  const moveUnderlayMode = usePlanStore((s) => s.moveUnderlayMode);
  const setMoveUnderlayMode = usePlanStore((s) => s.setMoveUnderlayMode);
  const showCables2d = usePlanStore((s) => s.showCables2d);
  const setShowCables2d = usePlanStore((s) => s.setShowCables2d);

  const setPlanName = usePlanStore((s) => s.setPlanName);
  const setCeilingHeight = usePlanStore((s) => s.setCeilingHeight);
  const updateRoom = usePlanStore((s) => s.updateRoom);
  const updateElement = usePlanStore((s) => s.updateElement);
  const updateOpening = usePlanStore((s) => s.updateOpening);
  const updateWall = usePlanStore((s) => s.updateWall);
  const removeById = usePlanStore((s) => s.removeById);
  const setUnderlay = usePlanStore((s) => s.setUnderlay);
  const updateUnderlay = usePlanStore((s) => s.updateUnderlay);

  const underlayInputRef = useRef<HTMLInputElement | null>(null);

  const selectedRoom = plan.rooms.find((r) => r.id === selectedId);
  const selectedElement = plan.elements.find((el) => el.id === selectedId);
  const selectedOpening = plan.openings.find((o) => o.id === selectedId);
  const selectedWall = plan.walls.find((w) => w.id === selectedId);

  const handleUnderlayUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUnderlay({
          dataUrl: reader.result,
          scale: 0.01,
          offset: { x: 0, y: 0 },
          opacity: 0.45,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const openingWall = selectedOpening
    ? plan.walls.find((w) => w.id === selectedOpening.wallId)
    : undefined;
  const maxOpeningOffset = openingWall
    ? Math.max(0, Number((dist(openingWall.a, openingWall.b) - (selectedOpening?.width ?? 0)).toFixed(2)))
    : 20;

  return (
    <aside className="no-print flex w-full shrink-0 flex-col gap-3 overflow-y-auto border-t border-slate-800 bg-slate-900/70 p-3.5 lg:max-h-[calc(100vh-58px)] lg:w-96 lg:border-l lg:border-t-0">
      {resultsSlot}

      <section className="rounded-xl bg-slate-900 p-3.5 ring-1 ring-slate-800">
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
          {uk.sidebar.selectionSection}
        </h2>

        {!selectedRoom && !selectedElement && !selectedOpening && !selectedWall && (
          <p className="text-xs text-slate-400">{uk.sidebar.noSelection}</p>
        )}

        {selectedRoom && (
          <div className="space-y-2.5">
            <label className="block text-xs text-slate-300">
              <span className="mb-1 block text-slate-400">{uk.sidebar.roomName}</span>
              <input
                type="text"
                value={selectedRoom.name}
                onChange={(e) => updateRoom(selectedRoom.id, { name: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-amber-400"
              />
            </label>

            <label className="block text-xs text-slate-300">
              <span className="mb-1 block text-slate-400">{uk.sidebar.roomType}</span>
              <select
                value={selectedRoom.type}
                onChange={(e) =>
                  updateRoom(selectedRoom.id, { type: e.target.value as RoomType })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-amber-400"
              >
                {ROOM_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {uk.roomTypes[rt]}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center justify-between rounded-lg bg-slate-950 px-2.5 py-1.5 text-xs ring-1 ring-slate-800">
              <span className="text-slate-400">{uk.sidebar.roomArea}</span>
              <span className="font-semibold text-amber-400">
                {formatArea(polygonArea(selectedRoom.polygon))}
              </span>
            </div>

            <Button
              variant="danger"
              size="sm"
              className="w-full"
              onClick={() => removeById(selectedRoom.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{uk.sidebar.deleteSelected}</span>
            </Button>
          </div>
        )}

        {selectedElement && (
          <div className="space-y-2.5">
            <div className="rounded-lg bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-amber-300 ring-1 ring-slate-800">
              {uk.elementKinds[selectedElement.kind]}
            </div>

            {selectedElement.kind === 'power' && (
              <label className="block text-xs text-slate-300">
                <span className="mb-1 block text-slate-400">{uk.sidebar.powerPreset}</span>
                <select
                  value={selectedElement.preset ?? 'stove'}
                  onChange={(e) => {
                    const nextPreset = e.target.value as PowerPreset;
                    const cfg = POWER_PRESETS[nextPreset];
                    updateElement(selectedElement.id, {
                      preset: nextPreset,
                      powerW: cfg.powerW,
                      mountHeight: cfg.mountHeight,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-amber-400"
                >
                  {POWER_PRESET_KEYS.map((pk) => (
                    <option key={pk} value={pk}>
                      {POWER_PRESETS[pk].label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <NumberField
              label={uk.sidebar.mountHeight}
              value={selectedElement.mountHeight}
              min={0.05}
              max={plan.ceilingHeight}
              step={0.05}
              onChange={(val) => updateElement(selectedElement.id, { mountHeight: val })}
            />

            {(selectedElement.kind === 'power' ||
              selectedElement.kind === 'socket' ||
              selectedElement.kind === 'light') && (
              <NumberField
                label={uk.sidebar.powerW}
                value={
                  selectedElement.powerW ??
                  (selectedElement.kind === 'power'
                    ? POWER_PRESETS[selectedElement.preset ?? 'stove'].powerW
                    : selectedElement.kind === 'socket'
                    ? SOCKET_POWER_W
                    : LIGHT_POWER_W)
                }
                min={5}
                max={12000}
                step={50}
                onChange={(val) => updateElement(selectedElement.id, { powerW: val })}
              />
            )}

            <label className="block text-xs text-slate-300">
              <span className="mb-1 block text-slate-400">{uk.sidebar.elementLabel}</span>
              <input
                type="text"
                value={selectedElement.label ?? ''}
                onChange={(e) =>
                  updateElement(selectedElement.id, {
                    label: e.target.value || undefined,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-amber-400"
              />
            </label>

            <Button
              variant="danger"
              size="sm"
              className="w-full"
              onClick={() => removeById(selectedElement.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{uk.sidebar.deleteSelected}</span>
            </Button>
          </div>
        )}

        {selectedOpening && (
          <div className="space-y-2.5">
            <div className="rounded-lg bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-blue-300 ring-1 ring-slate-800">
              {uk.openingKinds[selectedOpening.kind]}
            </div>
            <NumberField
              label={uk.sidebar.openingWidth}
              value={selectedOpening.width}
              min={0.4}
              max={3.5}
              step={0.05}
              onChange={(val) => updateOpening(selectedOpening.id, { width: val })}
            />
            <NumberField
              label={uk.sidebar.openingHeight}
              value={selectedOpening.height}
              min={0.4}
              max={plan.ceilingHeight}
              step={0.05}
              onChange={(val) => updateOpening(selectedOpening.id, { height: val })}
            />
            <NumberField
              label={uk.sidebar.openingSill}
              value={selectedOpening.sill}
              min={0}
              max={2.2}
              step={0.05}
              onChange={(val) => updateOpening(selectedOpening.id, { sill: val })}
            />
            <NumberField
              label={uk.sidebar.openingOffset}
              value={selectedOpening.offset}
              min={0}
              max={maxOpeningOffset}
              step={0.05}
              onChange={(val) => updateOpening(selectedOpening.id, { offset: val })}
            />
            <Button
              variant="danger"
              size="sm"
              className="w-full"
              onClick={() => removeById(selectedOpening.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{uk.sidebar.deleteSelected}</span>
            </Button>
          </div>
        )}

        {selectedWall && (
          <div className="space-y-2.5">
            <NumberField
              label={uk.sidebar.wallThickness}
              value={selectedWall.thickness}
              min={0.08}
              max={0.6}
              step={0.02}
              onChange={(val) => updateWall(selectedWall.id, { thickness: val })}
            />
            <Button
              variant="danger"
              size="sm"
              className="w-full"
              onClick={() => removeById(selectedWall.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{uk.sidebar.deleteSelected}</span>
            </Button>
          </div>
        )}
      </section>

      <section className="rounded-xl bg-slate-900 p-3.5 ring-1 ring-slate-800">
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
          {uk.sidebar.projectSection}
        </h2>

        <div className="space-y-2.5">
          <label className="block text-xs text-slate-300">
            <span className="mb-1 block text-slate-400">{uk.sidebar.planName}</span>
            <input
              type="text"
              value={plan.name}
              onChange={(e) => setPlanName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-amber-400"
            />
          </label>

          <NumberField
            label={uk.sidebar.ceilingHeight}
            value={plan.ceilingHeight}
            min={2.4}
            max={4.0}
            step={0.05}
            onChange={setCeilingHeight}
          />

          <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={showCables2d}
              onChange={(e) => setShowCables2d(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-amber-500"
            />
            <span>{uk.sidebar.showCables2d}</span>
          </label>
        </div>
      </section>

      <section className="rounded-xl bg-slate-900 p-3.5 ring-1 ring-slate-800">
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
          {uk.sidebar.underlaySection}
        </h2>

        <div className="space-y-2.5">
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => underlayInputRef.current?.click()}
          >
            <ImagePlus className="h-4 w-4 text-blue-400" />
            <span>{uk.sidebar.uploadUnderlay}</span>
          </Button>

          <input
            ref={underlayInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUnderlayUpload}
            className="hidden"
          />

          {plan.underlay && (
            <div className="space-y-2.5 pt-1">
              <label className="block text-xs text-slate-300">
                <div className="mb-1 flex justify-between text-slate-400">
                  <span>{uk.sidebar.underlayOpacity}</span>
                  <span>{Math.round(plan.underlay.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  value={plan.underlay.opacity}
                  onChange={(e) => updateUnderlay({ opacity: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label={uk.sidebar.underlayOffsetX}
                  value={plan.underlay.offset.x}
                  step={0.1}
                  onChange={(x) =>
                    updateUnderlay({ offset: { x, y: plan.underlay?.offset.y ?? 0 } })
                  }
                />
                <NumberField
                  label={uk.sidebar.underlayOffsetY}
                  value={plan.underlay.offset.y}
                  step={0.1}
                  onChange={(y) =>
                    updateUnderlay({ offset: { x: plan.underlay?.offset.x ?? 0, y } })
                  }
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setTool('select');
                  setMoveUnderlayMode(!moveUnderlayMode);
                }}
                className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  moveUnderlayMode
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-950 text-slate-300 ring-1 ring-slate-700 hover:bg-slate-800'
                }`}
              >
                <Move className="h-3.5 w-3.5" />
                <span>{uk.sidebar.moveUnderlayMode}</span>
              </button>

              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  setMoveUnderlayMode(false);
                  setTool('calibrate');
                }}
              >
                <Ruler className="h-3.5 w-3.5 text-amber-400" />
                <span>{uk.sidebar.calibrateBtn}</span>
              </Button>

              <Button
                variant="danger"
                size="sm"
                className="w-full"
                onClick={() => {
                  setMoveUnderlayMode(false);
                  setUnderlay(undefined);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{uk.sidebar.removeUnderlay}</span>
              </Button>
            </div>
          )}
        </div>
      </section>
    </aside>
  );
}
