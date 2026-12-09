import {
  BREAKER_STEPS_A,
  CABLES,
  COS_PHI,
  DEMAND_FACTOR,
  LIGHT_POWER_W,
  MAIN_BREAKER_STEPS_A,
  MAIN_COS_PHI,
  PANEL_FILL_FACTOR,
  PANEL_SIZES_MODULES,
  POWER_PRESETS,
  RCD,
  SOCKET_POWER_W,
  VOLTAGE_V,
} from '../config/norms';
import { uk } from '../i18n/uk';
import { PlanElement } from '../types/plan';
import { roundTo } from './geometry';
import { LineKind } from './grouping';

export interface LineProtectionResult {
  powerW: number;
  currentA: number;
  breakerA: number;
  warning?: string;
}

export interface PanelProtectionSummary {
  totalPowerW: number;
  mainBreakerA: number;
  rcdCount: number;
  panelModules: number;
  panelSize: number;
}

export function computeLinePowerW(kind: LineKind, points: PlanElement[]): number {
  let sum = 0;
  for (const pt of points) {
    if (kind === 'light') {
      if (pt.kind === 'light') {
        sum += pt.powerW ?? LIGHT_POWER_W;
      }
    } else if (kind === 'socket') {
      if (pt.kind === 'socket') {
        sum += pt.powerW ?? SOCKET_POWER_W;
      }
    } else if (kind === 'power') {
      const presetPower = POWER_PRESETS[pt.preset ?? 'stove'].powerW;
      sum += pt.powerW ?? presetPower;
    }
  }
  return roundTo(sum, 2);
}

export function computeLineProtection(
  kind: LineKind,
  points: PlanElement[]
): LineProtectionResult {
  const powerW = computeLinePowerW(kind, points);
  const currentRaw = powerW / (VOLTAGE_V * COS_PHI[kind]);
  const currentA = roundTo(currentRaw, 2);

  const cableSpec = CABLES[kind];
  let step: number = BREAKER_STEPS_A[BREAKER_STEPS_A.length - 1];
  for (const s of BREAKER_STEPS_A) {
    if (s >= currentRaw - 1e-9) {
      step = s;
      break;
    }
  }

  const breakerA = Math.max(cableSpec.minBreakerA, step);
  const isOverloaded =
    breakerA > cableSpec.maxBreakerA || currentRaw > cableSpec.maxBreakerA + 1e-9;

  return {
    powerW,
    currentA,
    breakerA,
    warning: isOverloaded ? uk.calc.overloadWarning : undefined,
  };
}

export function computePanelProtection(
  lines: { kind: LineKind; wet: boolean; powerW: number }[]
): PanelProtectionSummary {
  if (lines.length === 0) {
    return {
      totalPowerW: 0,
      mainBreakerA: MAIN_BREAKER_STEPS_A[0],
      rcdCount: 0,
      panelModules: 0,
      panelSize: PANEL_SIZES_MODULES[0],
    };
  }

  const totalPowerW = roundTo(
    lines.reduce((acc, l) => acc + l.powerW, 0),
    2
  );

  const wetLinesCount = lines.filter((l) => l.wet).length;
  const dryProtectedCount = lines.filter(
    (l) => !l.wet && (l.kind === 'socket' || l.kind === 'power')
  ).length;

  const wetRcd = wetLinesCount > 0 ? Math.ceil(wetLinesCount / RCD.maxLinesPerRcd) : 0;
  const dryRcd =
    dryProtectedCount > 0 ? Math.ceil(dryProtectedCount / RCD.maxLinesPerRcd) : 0;
  const rcdCount = wetRcd + dryRcd;

  const mainCurrent = (totalPowerW * DEMAND_FACTOR) / (VOLTAGE_V * MAIN_COS_PHI);
  let mainBreakerA: number = MAIN_BREAKER_STEPS_A[MAIN_BREAKER_STEPS_A.length - 1];
  for (const step of MAIN_BREAKER_STEPS_A) {
    if (step >= mainCurrent - 1e-9) {
      mainBreakerA = step;
      break;
    }
  }

  const panelModules = lines.length + rcdCount * 2 + 2;
  const requiredWithReserve = panelModules * PANEL_FILL_FACTOR;
  let panelSize: number = PANEL_SIZES_MODULES[PANEL_SIZES_MODULES.length - 1];
  for (const size of PANEL_SIZES_MODULES) {
    if (size >= requiredWithReserve - 1e-9) {
      panelSize = size;
      break;
    }
  }

  return {
    totalPowerW,
    mainBreakerA,
    rcdCount,
    panelModules,
    panelSize,
  };
}
