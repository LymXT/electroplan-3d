import {
  AppWindow,
  BrickWall,
  Cpu,
  DoorOpen,
  Lightbulb,
  MousePointer2,
  Plug,
  Ruler,
  Server,
  SquareDashed,
  ToggleLeft,
} from 'lucide-react';
import { POWER_PRESETS } from '../../config/norms';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { PowerPreset, Tool } from '../../types/plan';

interface ToolButtonDef {
  id: Tool;
  label: string;
  hint: string;
  Icon: typeof MousePointer2;
  requiresUnderlay?: boolean;
}

const TOOL_BUTTONS: ToolButtonDef[] = [
  { id: 'select', label: uk.tools.select, hint: uk.toolHints.select, Icon: MousePointer2 },
  { id: 'room', label: uk.tools.room, hint: uk.toolHints.room, Icon: SquareDashed },
  { id: 'wall', label: uk.tools.wall, hint: uk.toolHints.wall, Icon: BrickWall },
  { id: 'door', label: uk.tools.door, hint: uk.toolHints.door, Icon: DoorOpen },
  { id: 'window', label: uk.tools.window, hint: uk.toolHints.window, Icon: AppWindow },
  { id: 'light', label: uk.tools.light, hint: uk.toolHints.light, Icon: Lightbulb },
  { id: 'switch', label: uk.tools.switch, hint: uk.toolHints.switch, Icon: ToggleLeft },
  { id: 'socket', label: uk.tools.socket, hint: uk.toolHints.socket, Icon: Plug },
  { id: 'power', label: uk.tools.power, hint: uk.toolHints.power, Icon: Cpu },
  { id: 'panel', label: uk.tools.panel, hint: uk.toolHints.panel, Icon: Server },
  {
    id: 'calibrate',
    label: uk.tools.calibrate,
    hint: uk.toolHints.calibrate,
    Icon: Ruler,
    requiresUnderlay: true,
  },
];

const POWER_PRESET_KEYS: PowerPreset[] = ['stove', 'washer', 'boiler', 'ac', 'dishwasher'];

export function Toolbar2D() {
  const tool = usePlanStore((s) => s.tool);
  const setTool = usePlanStore((s) => s.setTool);
  const activePower = usePlanStore((s) => s.activePower);
  const setActivePower = usePlanStore((s) => s.setActivePower);
  const hasUnderlay = usePlanStore((s) => Boolean(s.plan.underlay));

  return (
    <div className="flex flex-col gap-2 border-b border-slate-800 bg-slate-900/90 px-3 py-2">
      <div className="flex flex-wrap items-center gap-1">
        {TOOL_BUTTONS.map(({ id, label, hint, Icon, requiresUnderlay }) => {
          const disabled = Boolean(requiresUnderlay && !hasUnderlay);
          const isActive = tool === id;
          return (
            <button
              key={id}
              type="button"
              title={hint}
              disabled={disabled}
              onClick={() => setTool(id)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                  : 'bg-slate-950/60 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800 hover:text-white'
              } disabled:cursor-not-allowed disabled:opacity-35`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>{uk.toolHints[tool]}</span>

        {tool === 'power' && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-slate-300">{uk.editor2d.activePreset}:</span>
            {POWER_PRESET_KEYS.map((presetKey) => {
              const preset = POWER_PRESETS[presetKey];
              const active = activePower === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => setActivePower(presetKey)}
                  className={`rounded-md px-2 py-0.5 text-xs font-medium transition ${
                    active
                      ? 'bg-red-500/25 text-red-200 ring-1 ring-red-400'
                      : 'bg-slate-950 text-slate-400 ring-1 ring-slate-800 hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
