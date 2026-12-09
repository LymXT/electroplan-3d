import { CLIP_STEP_M, CONTINGENCY_RATE } from '../config/norms';
import { PRICE_UNITS, PriceKey, PriceMap } from '../config/prices';
import { uk } from '../i18n/uk';
import { Plan } from '../types/plan';
import { EstimateOptions } from '../utils/persist';
import { roundTo } from './geometry';
import { LineKind } from './grouping';

export interface EstimateItem {
  id: string;
  priceKey: PriceKey;
  label: string;
  unit: string;
  qty: number;
  unitPrice: number;
  sum: number;
}

export interface EstimateResult {
  items: EstimateItem[];
  subtotal: number;
  contingency: number;
  total: number;
}

function breakerRatingToPriceKey(breakerA: number): PriceKey {
  if (breakerA <= 6) return 'breaker_6';
  if (breakerA <= 10) return 'breaker_10';
  if (breakerA <= 16) return 'breaker_16';
  if (breakerA <= 20) return 'breaker_20';
  if (breakerA <= 25) return 'breaker_25';
  return 'breaker_32';
}

function panelSizeToPriceKey(panelSize: number): PriceKey {
  if (panelSize <= 12) return 'panel_12';
  if (panelSize <= 18) return 'panel_18';
  if (panelSize <= 24) return 'panel_24';
  if (panelSize <= 36) return 'panel_36';
  return 'panel_48';
}

export function buildEstimate(params: {
  plan: Plan;
  lines: { breakerA: number }[];
  cableByType: Record<LineKind, number>;
  totalCableM: number;
  mainBreakerA: number;
  rcdCount: number;
  panelSize: number;
  prices: PriceMap;
  options: EstimateOptions;
}): EstimateResult {
  const {
    plan,
    lines,
    cableByType,
    totalCableM,
    mainBreakerA,
    rcdCount,
    panelSize,
    prices,
    options,
  } = params;

  const items: EstimateItem[] = [];

  const pushItem = (priceKey: PriceKey, qty: number, customLabel?: string, idSuffix = '') => {
    if (qty <= 0) return;
    const unitPrice = prices[priceKey] ?? 0;
    const sum = roundTo(qty * unitPrice, 2);
    items.push({
      id: idSuffix ? `${priceKey}-${idSuffix}` : priceKey,
      priceKey,
      label: customLabel ?? uk.prices[priceKey],
      unit: PRICE_UNITS[priceKey],
      qty,
      unitPrice,
      sum,
    });
  };

  // 1. Cables
  pushItem('cable_light', cableByType.light);
  pushItem('cable_socket', cableByType.socket);
  pushItem('cable_power', cableByType.power);

  // 2. Line breakers by rating
  const breakerCounts = new Map<PriceKey, number>();
  for (const line of lines) {
    const key = breakerRatingToPriceKey(line.breakerA);
    breakerCounts.set(key, (breakerCounts.get(key) ?? 0) + 1);
  }
  const orderedBreakerKeys: PriceKey[] = [
    'breaker_6',
    'breaker_10',
    'breaker_16',
    'breaker_20',
    'breaker_25',
    'breaker_32',
  ];
  for (const bKey of orderedBreakerKeys) {
    const count = breakerCounts.get(bKey) ?? 0;
    pushItem(bKey, count);
  }

  // 3. Main breaker, RCDs, Panel enclosure
  if (lines.length > 0) {
    pushItem(
      'main_breaker',
      1,
      `${uk.prices.main_breaker} ${mainBreakerA} ${uk.units.a}`
    );
    pushItem('rcd_40_30', rcdCount);
    pushItem(panelSizeToPriceKey(panelSize), 1);
  }

  // 4. Wiring devices & accessories
  const socketsCount = plan.elements.filter((el) => el.kind === 'socket').length;
  const switchesCount = plan.elements.filter((el) => el.kind === 'switch').length;
  const lightsCount = plan.elements.filter((el) => el.kind === 'light').length;
  const powerCount = plan.elements.filter((el) => el.kind === 'power').length;

  pushItem('socket_device', socketsCount);
  pushItem('switch_device', switchesCount);
  pushItem('light_point', lightsCount);
  pushItem('power_outlet', powerCount);

  const backboxCount = socketsCount + switchesCount + powerCount;
  pushItem('backbox', backboxCount);

  if (plan.rooms.length > 0 && lines.length > 0) {
    pushItem('junction_box', plan.rooms.length);
  }

  if (totalCableM > 0) {
    pushItem('conduit', totalCableM);
    pushItem('clips', Math.ceil(totalCableM / CLIP_STEP_M));
  }

  // 5. Optional installation labor
  if (options.includeInstallation) {
    const totalPoints = socketsCount + switchesCount + lightsCount + powerCount;
    pushItem('install_point', totalPoints);
    pushItem('install_meter', totalCableM);
  }

  const subtotal = roundTo(
    items.reduce((acc, item) => acc + item.sum, 0),
    2
  );
  const contingency = options.includeContingency
    ? roundTo(subtotal * CONTINGENCY_RATE, 2)
    : 0;
  const total = roundTo(subtotal + contingency, 2);

  return {
    items,
    subtotal,
    contingency,
    total,
  };
}
