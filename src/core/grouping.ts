import {
  MAX_LIGHTS_PER_LINE,
  MAX_SOCKETS_PER_LINE,
  POWER_PRESETS,
} from '../config/norms';
import { uk } from '../i18n/uk';
import { PlanElement, Point, Room, RoomType } from '../types/plan';
import { manhattan, pointInPolygon, polygonCentroid } from './geometry';
import { orderPointsNearestNeighbor } from './routing';

export type LineKind = 'light' | 'socket' | 'power';

export interface GroupedLine {
  id: string;
  name: string;
  kind: LineKind;
  wet: boolean;
  points: PlanElement[];
}

interface RoomBucket {
  id: string;
  type: RoomType;
  centroid: Point;
  elements: PlanElement[];
}

function buildSortedBuckets(
  elements: PlanElement[],
  rooms: Room[],
  panelPos: Point
): RoomBucket[] {
  const bucketMap = new Map<string, RoomBucket>();

  for (const room of rooms) {
    bucketMap.set(room.id, {
      id: room.id,
      type: room.type,
      centroid: polygonCentroid(room.polygon),
      elements: [],
    });
  }

  const outsideElements: PlanElement[] = [];

  for (const el of elements) {
    if (el.kind === 'panel') continue;
    const matchedRoom = rooms.find((r) => pointInPolygon(el.pos, r.polygon));
    if (matchedRoom) {
      bucketMap.get(matchedRoom.id)!.elements.push(el);
    } else {
      outsideElements.push(el);
    }
  }

  const buckets = Array.from(bucketMap.values());

  if (outsideElements.length > 0) {
    const sx = outsideElements.reduce((acc, el) => acc + el.pos.x, 0);
    const sy = outsideElements.reduce((acc, el) => acc + el.pos.y, 0);
    buckets.push({
      id: '__outside__',
      type: 'other',
      centroid: { x: sx / outsideElements.length, y: sy / outsideElements.length },
      elements: outsideElements,
    });
  }

  buckets.sort((a, b) => {
    const da = manhattan(panelPos, a.centroid);
    const db = manhattan(panelPos, b.centroid);
    if (Math.abs(da - db) > 1e-9) return da - db;
    return a.id.localeCompare(b.id);
  });

  return buckets;
}

function groupSocketBuckets(
  buckets: RoomBucket[],
  panelPos: Point
): PlanElement[][] {
  const groups: PlanElement[][] = [];
  let current: PlanElement[] = [];

  for (const bucket of buckets) {
    const sockets = bucket.elements.filter((el) => el.kind === 'socket');
    if (sockets.length === 0) continue;

    if (sockets.length > MAX_SOCKETS_PER_LINE) {
      if (current.length > 0) {
        groups.push(current);
        current = [];
      }
      const ordered = orderPointsNearestNeighbor(panelPos, sockets);
      for (let i = 0; i < ordered.length; i += MAX_SOCKETS_PER_LINE) {
        const chunk = ordered.slice(i, i + MAX_SOCKETS_PER_LINE);
        if (chunk.length === MAX_SOCKETS_PER_LINE) {
          groups.push(chunk);
        } else {
          current = chunk;
        }
      }
    } else if (current.length + sockets.length <= MAX_SOCKETS_PER_LINE) {
      current.push(...sockets);
    } else {
      if (current.length > 0) {
        groups.push(current);
      }
      current = [...sockets];
    }
  }

  if (current.length > 0) {
    groups.push(current);
  }

  return groups;
}

export function groupElementsIntoLines(
  elements: PlanElement[],
  rooms: Room[],
  panel: PlanElement
): GroupedLine[] {
  const buckets = buildSortedBuckets(elements, rooms, panel.pos);
  const result: GroupedLine[] = [];

  // 1. Lighting lines (lights + switches)
  const lightGroups: { points: PlanElement[]; lightCount: number }[] = [];
  let currentLightGroup: { points: PlanElement[]; lightCount: number } | null = null;
  const orphanSwitches: PlanElement[] = [];

  for (const bucket of buckets) {
    const lights = bucket.elements.filter((el) => el.kind === 'light');
    const switches = bucket.elements.filter((el) => el.kind === 'switch');

    if (lights.length === 0) {
      if (switches.length > 0) {
        orphanSwitches.push(...switches);
      }
      continue;
    }

    if (lights.length > MAX_LIGHTS_PER_LINE) {
      if (currentLightGroup && currentLightGroup.points.length > 0) {
        lightGroups.push(currentLightGroup);
        currentLightGroup = null;
      }
      const orderedLights = orderPointsNearestNeighbor(panel.pos, lights);
      for (let i = 0; i < orderedLights.length; i += MAX_LIGHTS_PER_LINE) {
        const chunk = orderedLights.slice(i, i + MAX_LIGHTS_PER_LINE);
        const chunkPoints = i === 0 ? [...chunk, ...switches] : [...chunk];
        if (chunk.length === MAX_LIGHTS_PER_LINE) {
          lightGroups.push({ points: chunkPoints, lightCount: chunk.length });
        } else {
          currentLightGroup = { points: chunkPoints, lightCount: chunk.length };
        }
      }
    } else if (
      currentLightGroup &&
      currentLightGroup.lightCount + lights.length <= MAX_LIGHTS_PER_LINE
    ) {
      currentLightGroup.points.push(...lights, ...switches);
      currentLightGroup.lightCount += lights.length;
    } else {
      if (currentLightGroup && currentLightGroup.points.length > 0) {
        lightGroups.push(currentLightGroup);
      }
      currentLightGroup = {
        points: [...lights, ...switches],
        lightCount: lights.length,
      };
    }
  }

  if (currentLightGroup && currentLightGroup.points.length > 0) {
    lightGroups.push(currentLightGroup);
  }

  if (orphanSwitches.length > 0) {
    if (lightGroups.length === 0) {
      lightGroups.push({ points: [...orphanSwitches], lightCount: 0 });
    } else {
      for (const sw of orphanSwitches) {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < lightGroups.length; i += 1) {
          for (const pt of lightGroups[i].points) {
            const d = manhattan(sw.pos, pt.pos);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          }
        }
        lightGroups[bestIdx].points.push(sw);
      }
    }
  }

  lightGroups.forEach((grp, idx) => {
    result.push({
      id: `line-light-${idx + 1}`,
      name: `${uk.calc.lineLightPrefix}-${idx + 1}`,
      kind: 'light',
      wet: false,
      points: grp.points,
    });
  });

  // 2. Socket lines (dry vs wet bathroom rooms)
  const dryBuckets = buckets.filter((b) => b.type !== 'bathroom');
  const wetBuckets = buckets.filter((b) => b.type === 'bathroom');

  const drySocketGroups = groupSocketBuckets(dryBuckets, panel.pos);
  const wetSocketGroups = groupSocketBuckets(wetBuckets, panel.pos);

  let socketCounter = 0;
  for (const pts of drySocketGroups) {
    socketCounter += 1;
    result.push({
      id: `line-socket-${socketCounter}`,
      name: `${uk.calc.lineSocketPrefix}-${socketCounter}`,
      kind: 'socket',
      wet: false,
      points: pts,
    });
  }

  for (const pts of wetSocketGroups) {
    socketCounter += 1;
    result.push({
      id: `line-socket-wet-${socketCounter}`,
      name: `${uk.calc.lineSocketPrefix}-${socketCounter} (${uk.calc.lineWetSuffix})`,
      kind: 'socket',
      wet: true,
      points: pts,
    });
  }

  // 3. Power lines (dedicated 3x4 line per power element)
  const powerElements = elements
    .filter((el) => el.kind === 'power')
    .slice()
    .sort((a, b) => {
      const da = manhattan(panel.pos, a.pos);
      const db = manhattan(panel.pos, b.pos);
      if (Math.abs(da - db) > 1e-9) return da - db;
      return a.id.localeCompare(b.id);
    });

  powerElements.forEach((el, idx) => {
    const presetLabel = el.preset ? POWER_PRESETS[el.preset].label : uk.elementKinds.power;
    const baseName = el.label?.trim() || presetLabel;
    const sameCount = powerElements.filter(
      (other) => (other.label?.trim() || (other.preset ? POWER_PRESETS[other.preset].label : uk.elementKinds.power)) === baseName
    ).length;
    const suffix = sameCount > 1 ? ` #${idx + 1}` : '';

    result.push({
      id: `line-power-${idx + 1}-${el.id}`,
      name: `${baseName}${suffix}`,
      kind: 'power',
      wet: false,
      points: [el],
    });
  });

  return result;
}
