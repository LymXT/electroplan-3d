import {
  Download,
  FilePlus2,
  HelpCircle,
  Redo2,
  Sparkles,
  Undo2,
  Upload,
  Zap,
} from 'lucide-react';
import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { polygonArea } from '../../core/geometry';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { formatArea } from '../../utils/format';
import { exportPlanToJsonFile, parsePlanFromJsonFile } from '../../utils/persist';
import { HowItWorksModal } from '../common/HowItWorksModal';
import { Tabs } from './Tabs';

export function Header() {
  const plan = usePlanStore((s) => s.plan);
  const canUndo = usePlanStore((s) => s.past.length > 0);
  const canRedo = usePlanStore((s) => s.future.length > 0);
  const undo = usePlanStore((s) => s.undo);
  const redo = usePlanStore((s) => s.redo);
  const resetPlan = usePlanStore((s) => s.resetPlan);
  const loadDemo = usePlanStore((s) => s.loadDemo);
  const loadPlan = usePlanStore((s) => s.loadPlan);

  const [howOpen, setHowOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalArea = useMemo(
    () => plan.rooms.reduce((sum, r) => sum + polygonArea(r.polygon), 0),
    [plan.rooms]
  );

  const handleNew = () => {
    const hasContent =
      plan.rooms.length > 0 || plan.walls.length > 0 || plan.elements.length > 0;
    if (!hasContent || window.confirm(uk.header.confirmReset)) {
      resetPlan();
    }
  };

  const handleDemo = async () => {
    const ok = await loadDemo();
    if (!ok) {
      window.alert(uk.header.demoError);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const imported = await parsePlanFromJsonFile(file);
    if (!imported) {
      window.alert(uk.header.importError);
      return;
    }
    loadPlan(imported);
  };

  const handleExport = () => {
    exportPlanToJsonFile(plan);
  };

  return (
    <>
      <header className="no-print border-b border-slate-800/90 bg-slate-950/95 px-4 py-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-md shadow-amber-500/20">
              <Zap className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                  {uk.appTitle}
                </h1>
                <span className="hidden rounded-md bg-blue-500/15 px-2 py-0.5 text-xs font-medium text-blue-300 ring-1 ring-blue-500/30 md:inline-block">
                  {plan.name}
                </span>
                {totalArea > 0 && (
                  <span className="hidden rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30 sm:inline-block">
                    {uk.header.totalArea}: {formatArea(totalArea)}
                  </span>
                )}
              </div>
              <p className="hidden text-xs text-slate-400 2xl:block">{uk.appSubtitle}</p>
            </div>
          </div>

          <Tabs />

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              title={`${uk.header.undo} (Ctrl+Z)`}
              disabled={!canUndo}
              onClick={undo}
              className="rounded-lg bg-slate-900 p-1.5 text-slate-200 ring-1 ring-slate-700/80 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              title={`${uk.header.redo} (Ctrl+Y)`}
              disabled={!canRedo}
              onClick={redo}
              className="rounded-lg bg-slate-900 p-1.5 text-slate-200 ring-1 ring-slate-700/80 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setHowOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700/80 transition hover:bg-slate-800 hover:text-white sm:text-sm"
            >
              <HelpCircle className="h-4 w-4 text-amber-400" />
              <span className="hidden xl:inline">{uk.header.howItWorks}</span>
            </button>

            <button
              type="button"
              onClick={handleNew}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700/80 transition hover:bg-slate-800 hover:text-white sm:text-sm"
            >
              <FilePlus2 className="h-4 w-4 text-slate-400" />
              <span>{uk.header.newPlan}</span>
            </button>

            <button
              type="button"
              onClick={handleDemo}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600/90 px-3 py-1.5 text-xs font-medium text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-500 sm:text-sm"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>{uk.header.demo}</span>
            </button>

            <button
              type="button"
              onClick={handleImportClick}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700/80 transition hover:bg-slate-800 hover:text-white sm:text-sm"
            >
              <Upload className="h-4 w-4 text-slate-400" />
              <span>{uk.header.importJson}</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700/80 transition hover:bg-slate-800 hover:text-white sm:text-sm"
            >
              <Download className="h-4 w-4 text-slate-400" />
              <span>{uk.header.exportJson}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>
      </header>

      <HowItWorksModal open={howOpen} onClose={() => setHowOpen(false)} />
    </>
  );
}
