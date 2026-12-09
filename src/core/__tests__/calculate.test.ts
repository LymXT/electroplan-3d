import { describe, expect, it } from 'vitest';
import demoPlanJson from '../../../public/demo-plan.json';
import { DEFAULT_PRICES } from '../../config/prices';
import { Plan } from '../../types/plan';
import { buildEstimateCsv } from '../../utils/exportCsv';
import { calculate } from '../calculate';

describe('calculate', () => {
  it('matches Section 2.9 manual reference benchmark (17 m, 16 A, 3×2.5)', () => {
    const benchmarkPlan: Plan = {
      version: 1,
      name: 'Benchmark 2.9',
      ceilingHeight: 2.7,
      walls: [],
      rooms: [
        {
          id: 'r1',
          name: 'Room',
          type: 'living',
          polygon: [
            { x: -1, y: -1 },
            { x: 5, y: -1 },
            { x: 5, y: 6 },
            { x: -1, y: 6 },
          ],
        },
      ],
      openings: [],
      elements: [
        { id: 'panel', kind: 'panel', pos: { x: 0, y: 0 }, mountHeight: 1.5 },
        { id: 's1', kind: 'socket', pos: { x: 3, y: 0 }, mountHeight: 0.3 },
        { id: 's2', kind: 'socket', pos: { x: 3, y: 4 }, mountHeight: 0.3 },
      ],
    };

    const res = calculate(benchmarkPlan);
    expect(res.warnings).toHaveLength(0);
    expect(res.lines).toHaveLength(1);

    const line = res.lines[0];
    expect(line.horizontalM).toBeCloseTo(7.0, 5);
    expect(line.riserM).toBeCloseTo(1.0, 5);
    expect(line.dropsM).toBeCloseTo(6.6, 5);
    expect(line.verticalM).toBeCloseTo(7.6, 5);
    expect(line.allowanceM).toBeCloseTo(0.8, 5);
    expect(line.rawM).toBeCloseTo(15.4, 5);
    expect(line.totalM).toBeCloseTo(16.94, 5);
    expect(line.purchasedM).toBe(17);
    expect(line.powerW).toBe(400);
    expect(line.currentA).toBeCloseTo(1.93, 2);
    expect(line.breakerA).toBe(16);
    expect(line.cableMark).toContain('3×2.5');
    expect(res.totalCableM).toBe(17);
  });

  it('splits socket line when exceeding MAX_SOCKETS_PER_LINE (7 sockets -> 2 lines)', () => {
    const sockets = Array.from({ length: 7 }, (_, i) => ({
      id: `s-${i + 1}`,
      kind: 'socket' as const,
      pos: { x: 1 + i * 0.5, y: 1 },
      mountHeight: 0.3,
    }));

    const plan: Plan = {
      version: 1,
      name: 'Seven Sockets',
      ceilingHeight: 2.7,
      walls: [],
      rooms: [
        {
          id: 'r-living',
          name: 'Living',
          type: 'living',
          polygon: [
            { x: 0, y: 0 },
            { x: 6, y: 0 },
            { x: 6, y: 4 },
            { x: 0, y: 4 },
          ],
        },
      ],
      openings: [],
      elements: [
        { id: 'panel', kind: 'panel', pos: { x: 0.2, y: 0.2 }, mountHeight: 1.5 },
        ...sockets,
      ],
    };

    const res = calculate(plan);
    const socketLines = res.lines.filter((l) => l.kind === 'socket');
    expect(socketLines).toHaveLength(2);
    expect(socketLines[0].points).toHaveLength(6);
    expect(socketLines[1].points).toHaveLength(1);
  });

  it('isolates bathroom wet sockets into a dedicated wet line with separate RCD', () => {
    const plan: Plan = {
      version: 1,
      name: 'Wet vs Dry',
      ceilingHeight: 2.7,
      walls: [],
      rooms: [
        {
          id: 'r-hall',
          name: 'Hall',
          type: 'hall',
          polygon: [
            { x: 0, y: 0 },
            { x: 3, y: 0 },
            { x: 3, y: 3 },
            { x: 0, y: 3 },
          ],
        },
        {
          id: 'r-bath',
          name: 'Bathroom',
          type: 'bathroom',
          polygon: [
            { x: 3, y: 0 },
            { x: 6, y: 0 },
            { x: 6, y: 3 },
            { x: 3, y: 3 },
          ],
        },
      ],
      openings: [],
      elements: [
        { id: 'panel', kind: 'panel', pos: { x: 0.5, y: 0.5 }, mountHeight: 1.5 },
        { id: 's-dry', kind: 'socket', pos: { x: 1.5, y: 1.5 }, mountHeight: 0.3 },
        { id: 's-wet', kind: 'socket', pos: { x: 4.5, y: 1.5 }, mountHeight: 0.3 },
        {
          id: 'pwr-stove',
          kind: 'power',
          preset: 'stove',
          powerW: 5000,
          pos: { x: 2.0, y: 2.0 },
          mountHeight: 0.1,
        },
      ],
    };

    const res = calculate(plan);
    const dryLines = res.lines.filter((l) => l.kind === 'socket' && !l.wet);
    const wetLines = res.lines.filter((l) => l.kind === 'socket' && l.wet);
    const powerLines = res.lines.filter((l) => l.kind === 'power');

    expect(dryLines).toHaveLength(1);
    expect(wetLines).toHaveLength(1);
    expect(powerLines).toHaveLength(1);
    expect(powerLines[0].cableMark).toContain('3×4');
    // 1 RCD for wet line + 1 RCD covering dry socket + power line (2 <= 3)
    expect(res.rcdCount).toBe(2);
  });

  it('returns warning and empty lines when panel is missing', () => {
    const plan: Plan = {
      version: 1,
      name: 'No Panel',
      ceilingHeight: 2.7,
      walls: [],
      rooms: [],
      openings: [],
      elements: [{ id: 's1', kind: 'socket', pos: { x: 1, y: 1 }, mountHeight: 0.3 }],
    };
    const res = calculate(plan);
    expect(res.lines).toHaveLength(0);
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it('produces non-zero deterministic results on public/demo-plan.json', () => {
    const demoPlan = demoPlanJson as unknown as Plan;

    const first = calculate(demoPlan);
    const second = calculate(demoPlan);

    expect(first).toEqual(second);
    expect(first.lines.length).toBeGreaterThanOrEqual(6);
    expect(first.totalCableM).toBeGreaterThan(50);
    expect(first.totalPowerW).toBeGreaterThan(9000);
    expect(first.estimate.total).toBeGreaterThan(5000);

    // Changing cable price or enabling labor recalculates estimate total deterministically
    const withHigherCablePrice = calculate(demoPlan, {
      ...DEFAULT_PRICES,
      cable_socket: DEFAULT_PRICES.cable_socket + 20,
    });
    expect(withHigherCablePrice.estimate.total).toBeGreaterThan(first.estimate.total);

    const withLabor = calculate(demoPlan, DEFAULT_PRICES, {
      includeInstallation: true,
      includeContingency: true,
    });
    expect(withLabor.estimate.total).toBeGreaterThan(first.estimate.total);

    // CSV export starts with UTF-8 BOM for Excel Cyrillic compatibility
    const csv = buildEstimateCsv(demoPlan.name, first);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain(demoPlan.name);
  });
});
