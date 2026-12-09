import { CABLES, MAIN_BREAKER_STEPS_A, PANEL_SIZES_MODULES } from '../config/norms';
import { DEFAULT_PRICES, PriceMap } from '../config/prices';
import { uk } from '../i18n/uk';
import { Plan } from '../types/plan';
import { EstimateOptions } from '../utils/persist';
import { computeLineCableLength, sumCablesByType } from './cables';
import { buildEstimate, EstimateItem } from './estimate';
import { groupElementsIntoLines, LineKind } from './grouping';
import { computeLineProtection, computePanelProtection } from './protection';
import { buildPath3d, orderPointsNearestNeighbor, Vec3Tuple } from './routing';

export interface LineResult {
  id: string;
  name: string;
  kind: LineKind;
  wet: boolean;
  cableMark: string;
  points: string[];
  horizontalM: number;
  riserM: number;
  dropsM: number;
  verticalM: number;
  allowanceM: number;
  rawM: number;
  totalM: number;
  purchasedM: number;
  powerW: number;
  currentA: number;
  breakerA: number;
  warning?: string;
  path3d: Vec3Tuple[];
}

export interface CalcResult {
  lines: LineResult[];
  cableByType: Record<LineKind, number>;
  totalCableM: number;
  totalPowerW: number;
  mainBreakerA: number;
  rcdCount: number;
  panelModules: number;
  panelSize: number;
  estimate: {
    items: EstimateItem[];
    subtotal: number;
    contingency: number;
    total: number;
  };
  warnings: string[];
}

export function calculate(
  plan: Plan,
  prices: PriceMap = DEFAULT_PRICES,
  options: EstimateOptions = { includeInstallation: false, includeContingency: true }
): CalcResult {
  const panel = plan.elements.find((el) => el.kind === 'panel');

  if (!panel) {
    return {
      lines: [],
      cableByType: { light: 0, socket: 0, power: 0 },
      totalCableM: 0,
      totalPowerW: 0,
      mainBreakerA: MAIN_BREAKER_STEPS_A[0],
      rcdCount: 0,
      panelModules: 0,
      panelSize: PANEL_SIZES_MODULES[0],
      estimate: { items: [], subtotal: 0, contingency: 0, total: 0 },
      warnings: [uk.calc.noPanelWarning],
    };
  }

  const grouped = groupElementsIntoLines(plan.elements, plan.rooms, panel);
  const warnings: string[] = [];

  const lines: LineResult[] = grouped.map((grp) => {
    const orderedPoints = orderPointsNearestNeighbor(panel.pos, grp.points);
    const path3d = buildPath3d(panel.pos, orderedPoints, plan.ceilingHeight);
    const cableMetrics = computeLineCableLength(
      panel.pos,
      orderedPoints,
      plan.ceilingHeight
    );
    const protection = computeLineProtection(grp.kind, orderedPoints);

    if (protection.warning) {
      warnings.push(`${grp.name}: ${protection.warning}`);
    }

    return {
      id: grp.id,
      name: grp.name,
      kind: grp.kind,
      wet: grp.wet,
      cableMark: CABLES[grp.kind].mark,
      points: orderedPoints.map((p) => p.id),
      horizontalM: cableMetrics.horizontalM,
      riserM: cableMetrics.riserM,
      dropsM: cableMetrics.dropsM,
      verticalM: cableMetrics.verticalM,
      allowanceM: cableMetrics.allowanceM,
      rawM: cableMetrics.rawM,
      totalM: cableMetrics.totalM,
      purchasedM: cableMetrics.purchasedM,
      powerW: protection.powerW,
      currentA: protection.currentA,
      breakerA: protection.breakerA,
      warning: protection.warning,
      path3d,
    };
  });

  const { cableByType, totalCableM } = sumCablesByType(lines);
  const panelSummary = computePanelProtection(lines);
  const estimate = buildEstimate({
    plan,
    lines,
    cableByType,
    totalCableM,
    mainBreakerA: panelSummary.mainBreakerA,
    rcdCount: panelSummary.rcdCount,
    panelSize: panelSummary.panelSize,
    prices,
    options,
  });

  return {
    lines,
    cableByType,
    totalCableM,
    totalPowerW: panelSummary.totalPowerW,
    mainBreakerA: panelSummary.mainBreakerA,
    rcdCount: panelSummary.rcdCount,
    panelModules: panelSummary.panelModules,
    panelSize: panelSummary.panelSize,
    estimate,
    warnings,
  };
}
