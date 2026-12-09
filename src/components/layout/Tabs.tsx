import { Box, Calculator, PenTool } from 'lucide-react';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { AppTab } from '../../types/plan';

const TAB_ITEMS: { id: AppTab; label: string; Icon: typeof PenTool }[] = [
  { id: '2d', label: uk.tabs.editor2d, Icon: PenTool },
  { id: '3d', label: uk.tabs.viewer3d, Icon: Box },
  { id: 'estimate', label: uk.tabs.estimate, Icon: Calculator },
];

export function Tabs() {
  const activeTab = usePlanStore((s) => s.activeTab);
  const setActiveTab = usePlanStore((s) => s.setActiveTab);

  return (
    <nav className="flex items-center gap-1 rounded-xl bg-slate-900/90 p-1 ring-1 ring-slate-800">
      {TAB_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all ${
              isActive
                ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow-sm shadow-amber-500/20'
                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
