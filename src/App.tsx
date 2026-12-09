import { useEffect, useMemo } from 'react';
import { CablesOverlay2D } from './components/editor2d/CablesOverlay2D';
import { Editor2D } from './components/editor2d/Editor2D';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { EstimateTable } from './components/results/EstimateTable';
import { LinesTable } from './components/results/LinesTable';
import { SummaryCards } from './components/results/SummaryCards';
import { Viewer3D } from './components/viewer3d/Viewer3D';
import { calculate } from './core/calculate';
import { usePlanStore } from './store/usePlanStore';

export function App() {
  const activeTab = usePlanStore((s) => s.activeTab);
  const plan = usePlanStore((s) => s.plan);
  const prices = usePlanStore((s) => s.prices);
  const estimateOptions = usePlanStore((s) => s.estimateOptions);
  const highlightedLineId = usePlanStore((s) => s.highlightedLineId);
  const setHighlightedLineId = usePlanStore((s) => s.setHighlightedLineId);
  const showCables2d = usePlanStore((s) => s.showCables2d);
  const undo = usePlanStore((s) => s.undo);
  const redo = usePlanStore((s) => s.redo);

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const handleGlobalUndoRedo = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      if (!(e.ctrlKey || e.metaKey)) return;

      if (e.code === 'KeyZ' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.code === 'KeyZ' && e.shiftKey) || e.code === 'KeyY') {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleGlobalUndoRedo);
    return () => window.removeEventListener('keydown', handleGlobalUndoRedo);
  }, [redo, undo]);

  const calcResult = useMemo(
    () => calculate(plan, prices, estimateOptions),
    [plan, prices, estimateOptions]
  );

  const highlightedElementIds = useMemo(() => {
    if (!highlightedLineId) return undefined;
    const line = calcResult.lines.find((l) => l.id === highlightedLineId);
    if (!line) return undefined;
    const panel = plan.elements.find((el) => el.kind === 'panel');
    const set = new Set<string>(line.points);
    if (panel) set.add(panel.id);
    return set;
  }, [calcResult.lines, highlightedLineId, plan.elements]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Header />

      <div className="flex flex-1 flex-col lg:flex-row">
        <main className="flex flex-1 flex-col overflow-auto p-3 sm:p-4">
          {activeTab === '2d' && (
            <Editor2D
              highlightedElementIds={highlightedElementIds}
              cablesOverlay={
                <CablesOverlay2D
                  lines={calcResult.lines}
                  showAll={showCables2d}
                  highlightedLineId={highlightedLineId}
                />
              }
            />
          )}

          {activeTab === '3d' && <Viewer3D calcResult={calcResult} />}

          {activeTab === 'estimate' && <EstimateTable result={calcResult} />}
        </main>

        {activeTab === '2d' && (
          <Sidebar
            resultsSlot={
              <>
                <SummaryCards result={calcResult} compact />
                <LinesTable
                  lines={calcResult.lines}
                  highlightedLineId={highlightedLineId}
                  onSelectLine={setHighlightedLineId}
                />
              </>
            }
          />
        )}
      </div>
    </div>
  );
}
