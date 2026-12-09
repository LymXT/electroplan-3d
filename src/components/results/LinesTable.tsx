import { AlertCircle, ChevronDown, ChevronUp, Droplets } from 'lucide-react';
import { useState } from 'react';
import { LineResult } from '../../core/calculate';
import { uk } from '../../i18n/uk';
import { formatCurrent, formatMeters, formatNumber } from '../../utils/format';

export function getLineColor(line: Pick<LineResult, 'kind' | 'wet'>): string {
  if (line.wet) return '#06b6d4';
  if (line.kind === 'light') return '#facc15';
  if (line.kind === 'socket') return '#3b82f6';
  return '#ef4444';
}

interface LinesTableProps {
  lines: LineResult[];
  highlightedLineId: string | null;
  onSelectLine?: (lineId: string | null) => void;
}

export function LinesTable({
  lines,
  highlightedLineId,
  onSelectLine,
}: LinesTableProps) {
  const [expandedFormulas, setExpandedFormulas] = useState<Record<string, boolean>>({});

  const toggleFormula = (id: string) => {
    setExpandedFormulas((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section className="rounded-xl bg-slate-900 p-3.5 ring-1 ring-slate-800">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
          {uk.calc.linesTitle} ({lines.length})
        </h2>
      </div>

      {lines.length === 0 ? (
        <p className="text-xs text-slate-400">{uk.calc.linesEmpty}</p>
      ) : (
        <div className="space-y-2">
          {lines.map((line) => {
            const isHighlighted = highlightedLineId === line.id;
            const isExpanded = Boolean(expandedFormulas[line.id]);
            const dotColor = getLineColor(line);

            return (
              <div
                key={line.id}
                onClick={() => {
                  if (!onSelectLine) return;
                  onSelectLine(isHighlighted ? null : line.id);
                }}
                className={`rounded-xl border p-2.5 text-xs transition ${
                  onSelectLine ? 'cursor-pointer' : ''
                } ${
                  isHighlighted
                    ? 'border-sky-400 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/75 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-100">
                        <span>{line.name}</span>
                        {line.wet && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 ring-1 ring-cyan-500/30">
                            <Droplets className="h-2.5 w-2.5" />
                            {uk.calc.wetBadge}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{line.cableMark}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-amber-400">
                      {formatMeters(line.purchasedM, 1)}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-300">
                      {formatCurrent(line.currentA)} · {line.breakerA} {uk.units.a}
                    </div>
                  </div>
                </div>

                {line.warning && (
                  <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-red-500/15 px-2 py-1 text-[11px] font-medium text-red-300 ring-1 ring-red-500/40">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                    <span>{line.warning}</span>
                  </div>
                )}

                <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFormula(line.id);
                    }}
                    className="no-print inline-flex items-center gap-1 text-[11px] font-medium text-blue-400 transition hover:text-blue-300"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3 w-3" />
                        <span>{uk.calc.hideFormula}</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3 w-3" />
                        <span>{uk.calc.howCalculated}</span>
                      </>
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 space-y-1 rounded-lg bg-slate-900/95 p-2 font-mono text-[11px] text-slate-300 ring-1 ring-slate-800"
                  >
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-400">{uk.calc.formulaHoriz}:</span>
                      <span>{formatMeters(line.horizontalM)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-400">{uk.calc.formulaRiser}:</span>
                      <span>{formatMeters(line.riserM)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-400">{uk.calc.formulaDrops}:</span>
                      <span>{formatMeters(line.dropsM)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-400">{uk.calc.formulaAllow}:</span>
                      <span>{formatMeters(line.allowanceM)}</span>
                    </div>
                    <div className="border-t border-slate-800 pt-1 text-slate-200">
                      {formatNumber(line.horizontalM)} + {formatNumber(line.riserM)} +{' '}
                      {formatNumber(line.dropsM)} + {formatNumber(line.allowanceM)} ={' '}
                      <span className="font-semibold text-white">
                        {formatMeters(line.rawM)}
                      </span>
                    </div>
                    <div className="text-amber-300">
                      {formatNumber(line.rawM)} × 1,10 = {formatNumber(line.totalM)} →{' '}
                      <span className="font-bold text-amber-400">
                        {formatMeters(line.purchasedM, 1)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
