import { CalcResult } from '../core/calculate';
import { uk } from '../i18n/uk';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildEstimateCsv(planName: string, result: CalcResult): string {
  const rows: (string | number)[][] = [
    [uk.appTitle, planName],
    [],
    [
      uk.estimate.colItem,
      uk.estimate.colUnit,
      uk.estimate.colQty,
      uk.estimate.colPrice,
      uk.estimate.colSum,
    ],
  ];

  for (const item of result.estimate.items) {
    rows.push([item.label, item.unit, item.qty, item.unitPrice, item.sum]);
  }

  rows.push([]);
  rows.push([uk.estimate.subtotal, '', '', '', result.estimate.subtotal]);
  if (result.estimate.contingency > 0) {
    rows.push([uk.estimate.contingency, '', '', '', result.estimate.contingency]);
  }
  rows.push([uk.estimate.total, '', '', '', result.estimate.total]);

  const csvBody = rows.map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');
  // Prepend UTF-8 BOM so Microsoft Excel renders Ukrainian Cyrillic properly
  return `\uFEFF${csvBody}`;
}

export function downloadEstimateCsv(planName: string, result: CalcResult): void {
  const csvWithBom = buildEstimateCsv(planName, result);
  const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = planName.trim().replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'electroplan';
  anchor.href = url;
  anchor.download = `${safeName}_estimate.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
