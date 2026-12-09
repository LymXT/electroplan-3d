import { uk } from '../i18n/uk';

const numFmt1 = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const numFmt2 = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const currencyFmt = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const currencyExactFmt = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatNumber(value: number, fractionDigits: 1 | 2 = 2): string {
  return (fractionDigits === 1 ? numFmt1 : numFmt2).format(value);
}

export function formatMeters(meters: number, fractionDigits: 1 | 2 = 2): string {
  return `${formatNumber(meters, fractionDigits)} ${uk.units.m}`;
}

export function formatArea(areaM2: number): string {
  return `${numFmt1.format(areaM2)} ${uk.units.m2}`;
}

export function formatPower(watts: number): string {
  if (watts >= 1000) {
    return `${numFmt2.format(watts / 1000)} ${uk.units.kw}`;
  }
  return `${Math.round(watts)} ${uk.units.w}`;
}

export function formatCurrent(amps: number): string {
  return `${numFmt2.format(amps)} ${uk.units.a}`;
}

export function formatCurrency(uah: number, exact = false): string {
  const formatted = exact ? currencyExactFmt.format(uah) : currencyFmt.format(Math.round(uah));
  return `${formatted} ${uk.units.uah}`;
}
