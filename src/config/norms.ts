import { uk } from '../i18n/uk';

export const VOLTAGE_V = 230; // single-phase
export const PANEL_HEIGHT_M = 1.5; // panel mounting height
export const ROUTE_OFFSET_FROM_CEILING_M = 0.2; // cable run level below ceiling
export const RESERVE_FACTOR = 0.10; // 10% reserve
export const POINT_ALLOWANCE_M = 0.15; // stripping/termination per point
export const PANEL_ALLOWANCE_M = 0.50; // per line, inside the panel
export const MIN_DROP_M = 0.15; // minimum vertical segment to a point

export const DEFAULT_CEILING_HEIGHT_M = 2.7;
export const DEFAULT_WALL_THICKNESS_M = 0.2;

export const DEFAULT_MOUNT_HEIGHT_M = {
  socket: 0.3,
  switch: 0.9,
  light: 0, // resolved dynamically to ceilingHeight
  panel: 1.5,
} as const;

export const OPENING_DEFAULTS = {
  door: { width: 0.9, height: 2.1, sill: 0 },
  window: { width: 1.2, height: 1.4, sill: 0.9 },
} as const;

export const POWER_PRESETS = {
  stove: { label: uk.powerPresets.stove, powerW: 5000, mountHeight: 0.1 },
  washer: { label: uk.powerPresets.washer, powerW: 2200, mountHeight: 0.3 },
  boiler: { label: uk.powerPresets.boiler, powerW: 2000, mountHeight: 1.8 },
  ac: { label: uk.powerPresets.ac, powerW: 2500, mountHeight: 2.2 },
  dishwasher: { label: uk.powerPresets.dishwasher, powerW: 2000, mountHeight: 0.3 },
} as const;

export const LIGHT_POWER_W = 60; // design power per light point
export const SOCKET_POWER_W = 200; // design average per socket (diversity inside a group)
export const COS_PHI = { light: 1.0, socket: 0.9, power: 1.0 } as const;

export const MAX_LIGHTS_PER_LINE = 8;
export const MAX_SOCKETS_PER_LINE = 6;

export const CABLES = {
  light: { mark: uk.cableMarks.light, section: 1.5, maxBreakerA: 10, minBreakerA: 10 },
  socket: { mark: uk.cableMarks.socket, section: 2.5, maxBreakerA: 16, minBreakerA: 16 },
  power: { mark: uk.cableMarks.power, section: 4.0, maxBreakerA: 25, minBreakerA: 16 },
} as const;

export const BREAKER_STEPS_A = [6, 10, 16, 20, 25, 32, 40, 50, 63] as const;
export const MAIN_BREAKER_STEPS_A = [25, 32, 40, 50, 63] as const;
export const DEMAND_FACTOR = 0.7; // simultaneity factor for the main input
export const MAIN_COS_PHI = 0.95;
export const RCD = { ratingA: 40, leakageMA: 30, maxLinesPerRcd: 3 } as const;
export const PANEL_SIZES_MODULES = [12, 18, 24, 36, 48] as const;
export const PANEL_FILL_FACTOR = 1.25; // free space reserve
export const CLIP_STEP_M = 0.4;
export const CONTINGENCY_RATE = 0.05;
