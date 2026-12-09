import { FileSpreadsheet, Printer, RotateCcw } from 'lucide-react';
import { CalcResult } from '../../core/calculate';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { downloadEstimateCsv } from '../../utils/exportCsv';
import { formatCurrency, formatCurrent, formatMeters, formatNumber } from '../../utils/format';
import { Button } from '../common/Button';
import { SummaryCards } from './SummaryCards';

interface EstimateTableProps {
  result: CalcResult;
}

export function EstimateTable({ result }: EstimateTableProps) {
  const planName = usePlanStore((s) => s.plan.name);
  const estimateOptions = usePlanStore((s) => s.estimateOptions);
  const setEstimateOptions = usePlanStore((s) => s.setEstimateOptions);
  const setPrice = usePlanStore((s) => s.setPrice);
  const resetPrices = usePlanStore((s) => s.resetPrices);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    downloadEstimateCsv(planName, result);
  };

  return (
    <div className="print-container mx-auto flex w-full max-w-6xl flex-col gap-5">
      <div className="print-only hidden border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold text-slate-900">
          {uk.appTitle} — {uk.estimate.printReportTitle}
        </h1>
        <p className="text-sm text-slate-700">{planName}</p>
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div>
          <h2 className="text-lg font-bold text-white">{uk.estimate.title}</h2>
          <p className="text-xs text-slate-400">{uk.estimate.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={resetPrices}
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
            <span>{uk.estimate.resetPrices}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={result.estimate.items.length === 0}
            onClick={handleExportCsv}
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
            <span>{uk.estimate.exportCsv}</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            disabled={result.estimate.items.length === 0}
            onClick={handlePrint}
          >
            <Printer className="h-4 w-4" />
            <span>{uk.estimate.printPdf}</span>
          </Button>
        </div>
      </div>

      <SummaryCards result={result} />

      <div className="print-card grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="text-xs text-slate-400">{uk.estimate.panelInfo}</div>
          <div className="mt-1 text-base font-semibold text-white">
            {result.lines.length > 0
              ? `${result.panelSize} ${uk.units.mod} (${result.panelModules} ${uk.units.mod})`
              : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="text-xs text-slate-400">{uk.estimate.rcdInfo}</div>
          <div className="mt-1 text-base font-semibold text-white">
            {result.rcdCount} {uk.units.pcs}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="text-xs text-slate-400">{uk.estimate.mainBreakerInfo}</div>
          <div className="mt-1 text-base font-semibold text-white">
            {result.lines.length > 0 ? `${result.mainBreakerA} ${uk.units.a}` : '—'}
          </div>
        </div>
      </div>

      <div className="no-print flex flex-wrap items-center gap-6 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2.5 text-slate-200">
          <input
            type="checkbox"
            checked={estimateOptions.includeInstallation}
            onChange={(e) =>
              setEstimateOptions({ includeInstallation: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-amber-500"
          />
          <span>{uk.estimate.includeInstallation}</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 text-slate-200">
          <input
            type="checkbox"
            checked={estimateOptions.includeContingency}
            onChange={(e) =>
              setEstimateOptions({ includeContingency: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-amber-500"
          />
          <span>{uk.estimate.includeContingency}</span>
        </label>
      </div>

      {result.estimate.items.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          {uk.estimate.emptyEstimate}
        </div>
      ) : (
        <div className="print-card overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">{uk.estimate.colItem}</th>
                  <th className="px-3 py-3 text-center">{uk.estimate.colUnit}</th>
                  <th className="px-3 py-3 text-right">{uk.estimate.colQty}</th>
                  <th className="px-3 py-3 text-right">{uk.estimate.colPrice}</th>
                  <th className="px-4 py-3 text-right">{uk.estimate.colSum}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {result.estimate.items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5 font-medium text-slate-100">
                      {item.label}
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-400">
                      {item.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-200">
                      {formatNumber(item.qty)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={item.unitPrice}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val) && val >= 0) {
                            setPrice(item.priceKey, val);
                          }
                        }}
                        className="print-price-input w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-right font-mono text-sm text-amber-300 outline-none focus:border-amber-400"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-white">
                      {formatCurrency(item.sum, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-700 bg-slate-950/80">
                <tr>
                  <td colSpan={4} className="px-4 py-2.5 text-right text-slate-400">
                    {uk.estimate.subtotal}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-200">
                    {formatCurrency(result.estimate.subtotal, true)}
                  </td>
                </tr>
                {estimateOptions.includeContingency && (
                  <tr>
                    <td colSpan={4} className="px-4 py-2 text-right text-slate-400">
                      {uk.estimate.contingency}
                    </td>
                    <td className="px-4 py-2 text-right font-mono text-slate-300">
                      {formatCurrency(result.estimate.contingency, true)}
                    </td>
                  </tr>
                )}
                <tr className="border-t border-slate-800">
                  <td
                    colSpan={4}
                    className="px-4 py-3.5 text-right text-base font-bold text-white"
                  >
                    {uk.estimate.total}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xl font-extrabold text-amber-400">
                    {formatCurrency(result.estimate.total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {result.lines.length > 0 && (
        <div className="print-card overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-amber-400">
            {uk.calc.linesTitle}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-3">{uk.calc.colLine}</th>
                  <th className="px-3 py-2">{uk.calc.colCable}</th>
                  <th className="px-3 py-2 text-right">{uk.calc.colLength}</th>
                  <th className="px-3 py-2 text-right">{uk.calc.colCurrent}</th>
                  <th className="py-2 pl-3 text-right">{uk.calc.colBreaker}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {result.lines.map((line) => (
                  <tr key={line.id}>
                    <td className="py-2 pr-3 font-medium text-slate-100">
                      {line.name}
                    </td>
                    <td className="px-3 py-2 text-slate-300">{line.cableMark}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-amber-400">
                      {formatMeters(line.purchasedM, 1)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-300">
                      {formatCurrent(line.currentA)}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono font-semibold text-slate-100">
                      {line.breakerA} {uk.units.a}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <footer className="rounded-xl border border-slate-800/80 bg-slate-900/50 px-4 py-3 text-center text-xs text-slate-400">
        {uk.estimate.disclaimer}
      </footer>
    </div>
  );
}
