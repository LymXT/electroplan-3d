import { AlertTriangle, Cable, Coins, ShieldCheck, Zap } from 'lucide-react';
import { CalcResult } from '../../core/calculate';
import { uk } from '../../i18n/uk';
import { formatCurrency, formatMeters, formatPower } from '../../utils/format';

interface SummaryCardsProps {
  result: CalcResult;
  compact?: boolean;
}

export function SummaryCards({ result, compact = false }: SummaryCardsProps) {
  return (
    <div className="space-y-2.5">
      {result.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-200">
          {result.warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
        <div className="rounded-xl bg-slate-900 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Cable className="h-3.5 w-3.5 text-blue-400" />
            <span>{uk.calc.summaryCable}</span>
          </div>
          <div className="mt-1 text-base font-bold text-white">
            {formatMeters(result.totalCableM, 1)}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span>{uk.calc.summaryPower}</span>
          </div>
          <div className="mt-1 text-base font-bold text-white">
            {formatPower(result.totalPowerW)}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>{uk.calc.summaryMainBreaker}</span>
          </div>
          <div className="mt-1 text-base font-bold text-white">
            {result.lines.length > 0 ? `${result.mainBreakerA} ${uk.units.a}` : '—'}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span>{uk.calc.summaryTotalCost}</span>
          </div>
          <div className="mt-1 text-base font-bold text-amber-400">
            {formatCurrency(result.estimate.total)}
          </div>
        </div>
      </div>
    </div>
  );
}
