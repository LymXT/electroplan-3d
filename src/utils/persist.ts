import { DEFAULT_CEILING_HEIGHT_M } from '../config/norms';
import { DEFAULT_PRICES, PriceKey, PriceMap } from '../config/prices';
import { uk } from '../i18n/uk';
import { Plan } from '../types/plan';

const PLAN_STORAGE_KEY = 'electroplan-3d:plan:v1';
const PRICES_STORAGE_KEY = 'electroplan-3d:prices:v1';
const ESTIMATE_OPTS_STORAGE_KEY = 'electroplan-3d:estimate-opts:v1';

export interface EstimateOptions {
  includeInstallation: boolean;
  includeContingency: boolean;
}

export function createEmptyPlan(): Plan {
  return {
    version: 1,
    name: uk.defaults.newPlanName,
    ceilingHeight: DEFAULT_CEILING_HEIGHT_M,
    walls: [],
    rooms: [],
    openings: [],
    elements: [],
  };
}

function isPoint(v: unknown): v is { x: number; y: number } {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as { x?: unknown }).x === 'number' &&
    Number.isFinite((v as { x: number }).x) &&
    typeof (v as { y?: unknown }).y === 'number' &&
    Number.isFinite((v as { y: number }).y)
  );
}

export function validatePlan(raw: unknown): Plan | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    return null;
  }
  if (typeof obj.name !== 'string' || typeof obj.ceilingHeight !== 'number' || !Number.isFinite(obj.ceilingHeight)) {
    return null;
  }
  if (
    !Array.isArray(obj.walls) ||
    !Array.isArray(obj.rooms) ||
    !Array.isArray(obj.openings) ||
    !Array.isArray(obj.elements)
  ) {
    return null;
  }

  for (const w of obj.walls) {
    if (typeof w !== 'object' || w === null) return null;
    const wall = w as Record<string, unknown>;
    if (typeof wall.id !== 'string' || !isPoint(wall.a) || !isPoint(wall.b) || typeof wall.thickness !== 'number') {
      return null;
    }
  }

  for (const r of obj.rooms) {
    if (typeof r !== 'object' || r === null) return null;
    const room = r as Record<string, unknown>;
    if (
      typeof room.id !== 'string' ||
      typeof room.name !== 'string' ||
      typeof room.type !== 'string' ||
      !Array.isArray(room.polygon) ||
      room.polygon.length < 3 ||
      !room.polygon.every(isPoint)
    ) {
      return null;
    }
  }

  for (const o of obj.openings) {
    if (typeof o !== 'object' || o === null) return null;
    const op = o as Record<string, unknown>;
    if (
      typeof op.id !== 'string' ||
      typeof op.wallId !== 'string' ||
      (op.kind !== 'door' && op.kind !== 'window') ||
      typeof op.offset !== 'number' ||
      typeof op.width !== 'number' ||
      typeof op.height !== 'number' ||
      typeof op.sill !== 'number'
    ) {
      return null;
    }
  }

  let panelSeen = false;
  const normalizedElements = [];
  for (const el of obj.elements) {
    if (typeof el !== 'object' || el === null) return null;
    const elem = el as Record<string, unknown>;
    if (
      typeof elem.id !== 'string' ||
      typeof elem.kind !== 'string' ||
      !isPoint(elem.pos) ||
      typeof elem.mountHeight !== 'number'
    ) {
      return null;
    }
    if (elem.kind === 'panel') {
      if (panelSeen) continue;
      panelSeen = true;
    }
    normalizedElements.push(elem);
  }

  const plan: Plan = {
    version: 1,
    name: obj.name,
    ceilingHeight: Math.min(4.0, Math.max(2.4, obj.ceilingHeight)),
    walls: obj.walls as Plan['walls'],
    rooms: obj.rooms as Plan['rooms'],
    openings: obj.openings as Plan['openings'],
    elements: normalizedElements as unknown as Plan['elements'],
  };

  if (typeof obj.underlay === 'object' && obj.underlay !== null) {
    const u = obj.underlay as Record<string, unknown>;
    if (
      typeof u.dataUrl === 'string' &&
      typeof u.scale === 'number' &&
      isPoint(u.offset) &&
      typeof u.opacity === 'number'
    ) {
      plan.underlay = {
        dataUrl: u.dataUrl,
        scale: u.scale,
        offset: u.offset,
        opacity: u.opacity,
      };
    }
  }

  return plan;
}

export function loadPlanFromStorage(): Plan {
  if (typeof window === 'undefined') {
    return createEmptyPlan();
  }
  try {
    const raw = window.localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return createEmptyPlan();
    const parsed: unknown = JSON.parse(raw);
    return validatePlan(parsed) ?? createEmptyPlan();
  } catch {
    return createEmptyPlan();
  }
}

export function savePlanToStorageImmediate(plan: Plan): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Ignore storage quota errors (e.g. oversized underlay image)
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export function savePlanToStorageDebounced(plan: Plan, delayMs = 300): void {
  if (typeof window === 'undefined') return;
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    savePlanToStorageImmediate(plan);
  }, delayMs);
}

export function exportPlanToJsonFile(plan: Plan): void {
  const json = JSON.stringify(plan, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = plan.name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'electroplan';
  anchor.href = url;
  anchor.download = `${safeName}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function parsePlanFromJsonFile(file: File): Promise<Plan | null> {
  try {
    const text = await file.text();
    const parsed: unknown = JSON.parse(text);
    return validatePlan(parsed);
  } catch {
    return null;
  }
}

export function loadPricesFromStorage(): PriceMap {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PRICES };
  }
  try {
    const raw = window.localStorage.getItem(PRICES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRICES };
    const parsed = JSON.parse(raw) as Partial<Record<PriceKey, unknown>>;
    const merged: PriceMap = { ...DEFAULT_PRICES };
    for (const key of Object.keys(DEFAULT_PRICES) as PriceKey[]) {
      const val = parsed[key];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        merged[key] = val;
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_PRICES };
  }
}

export function savePricesToStorage(prices: PriceMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRICES_STORAGE_KEY, JSON.stringify(prices));
  } catch {
    // Ignore storage errors
  }
}

export function loadEstimateOptionsFromStorage(): EstimateOptions {
  if (typeof window === 'undefined') {
    return { includeInstallation: false, includeContingency: true };
  }
  try {
    const raw = window.localStorage.getItem(ESTIMATE_OPTS_STORAGE_KEY);
    if (!raw) return { includeInstallation: false, includeContingency: true };
    const parsed = JSON.parse(raw) as Partial<EstimateOptions>;
    return {
      includeInstallation: Boolean(parsed.includeInstallation),
      includeContingency: parsed.includeContingency !== undefined ? Boolean(parsed.includeContingency) : true,
    };
  } catch {
    return { includeInstallation: false, includeContingency: true };
  }
}

export function saveEstimateOptionsToStorage(opts: EstimateOptions): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ESTIMATE_OPTS_STORAGE_KEY, JSON.stringify(opts));
  } catch {
    // Ignore storage errors
  }
}
