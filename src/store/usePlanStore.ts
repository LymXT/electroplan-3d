import { create } from 'zustand';
import { DEFAULT_PRICES, PriceKey, PriceMap } from '../config/prices';
import {
  AppTab,
  LayerVisibility,
  Opening,
  Plan,
  PlanElement,
  Point,
  PowerPreset,
  Room,
  Tool,
  Underlay,
  Wall,
} from '../types/plan';
import {
  createEmptyPlan,
  EstimateOptions,
  loadEstimateOptionsFromStorage,
  loadPlanFromStorage,
  loadPricesFromStorage,
  saveEstimateOptionsToStorage,
  savePlanToStorageDebounced,
  savePlanToStorageImmediate,
  savePricesToStorage,
  validatePlan,
} from '../utils/persist';

const MAX_HISTORY = 30;

function pushHistory(past: Plan[], snapshot: Plan): Plan[] {
  const next = [...past, snapshot];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

export interface PlanState {
  plan: Plan;
  past: Plan[];
  future: Plan[];
  activeTab: AppTab;
  tool: Tool;
  selectedId: string | null;
  highlightedLineId: string | null;
  activePower: PowerPreset;
  showCables2d: boolean;
  moveUnderlayMode: boolean;
  planLoadNonce: number;
  demoAutoRotate: boolean;
  layers: LayerVisibility;
  prices: PriceMap;
  estimateOptions: EstimateOptions;

  setActiveTab: (tab: AppTab) => void;
  setTool: (tool: Tool) => void;
  select: (id: string | null) => void;
  setHighlightedLineId: (id: string | null) => void;
  setActivePower: (preset: PowerPreset) => void;
  setShowCables2d: (show: boolean) => void;
  setMoveUnderlayMode: (enabled: boolean) => void;
  setDemoAutoRotate: (enabled: boolean) => void;
  toggleLayer: (layer: keyof LayerVisibility) => void;

  pushHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;

  setPlanName: (name: string) => void;
  setCeilingHeight: (height: number) => void;
  addRoom: (room: Room, newWalls?: Wall[]) => void;
  updateRoom: (id: string, patch: Partial<Omit<Room, 'id'>>) => void;
  addWall: (wall: Wall) => void;
  updateWall: (id: string, patch: Partial<Omit<Wall, 'id'>>) => void;
  addOpening: (opening: Opening) => void;
  updateOpening: (id: string, patch: Partial<Omit<Opening, 'id'>>) => void;
  addElement: (element: PlanElement) => void;
  updateElement: (id: string, patch: Partial<Omit<PlanElement, 'id'>>) => void;
  moveElement: (id: string, pos: Point) => void;
  removeById: (id: string) => void;
  setUnderlay: (underlay: Underlay | undefined) => void;
  updateUnderlay: (patch: Partial<Underlay>) => void;

  setPrice: (key: PriceKey, value: number) => void;
  resetPrices: () => void;
  setEstimateOptions: (patch: Partial<EstimateOptions>) => void;

  loadPlan: (plan: Plan) => void;
  resetPlan: () => void;
  loadDemo: () => Promise<boolean>;
}

export const usePlanStore = create<PlanState>((set, get) => {
  const commitPlan = (nextPlan: Plan, immediate = false) => {
    if (immediate) {
      savePlanToStorageImmediate(nextPlan);
    } else {
      savePlanToStorageDebounced(nextPlan, 300);
    }
  };

  return {
    plan: loadPlanFromStorage(),
    past: [],
    future: [],
    activeTab: '2d',
    tool: 'select',
    selectedId: null,
    highlightedLineId: null,
    activePower: 'stove',
    showCables2d: true,
    moveUnderlayMode: false,
    planLoadNonce: 0,
    demoAutoRotate: false,
    layers: {
      walls: true,
      cables: true,
      lights: true,
      sockets: true,
      power: true,
      elements: true,
      ceiling: false,
    },
    prices: loadPricesFromStorage(),
    estimateOptions: loadEstimateOptionsFromStorage(),

    setActiveTab: (activeTab) => set({ activeTab }),
    setTool: (tool) => set({ tool }),
    select: (selectedId) => set({ selectedId }),
    setHighlightedLineId: (highlightedLineId) => set({ highlightedLineId }),
    setActivePower: (activePower) => set({ activePower }),
    setShowCables2d: (showCables2d) => set({ showCables2d }),
    setMoveUnderlayMode: (moveUnderlayMode) => set({ moveUnderlayMode }),
    setDemoAutoRotate: (demoAutoRotate) => set({ demoAutoRotate }),

    toggleLayer: (layer) =>
      set((state) => ({
        layers: {
          ...state.layers,
          [layer]: !state.layers[layer],
        },
      })),

    pushHistorySnapshot: () =>
      set((state) => ({
        past: pushHistory(state.past, state.plan),
        future: [],
      })),

    undo: () =>
      set((state) => {
        if (state.past.length === 0) return state;
        const previous = state.past[state.past.length - 1];
        const nextPast = state.past.slice(0, -1);
        const nextFuture = [state.plan, ...state.future].slice(0, MAX_HISTORY);
        commitPlan(previous);
        return {
          plan: previous,
          past: nextPast,
          future: nextFuture,
          selectedId: null,
        };
      }),

    redo: () =>
      set((state) => {
        if (state.future.length === 0) return state;
        const next = state.future[0];
        const nextFuture = state.future.slice(1);
        const nextPast = pushHistory(state.past, state.plan);
        commitPlan(next);
        return {
          plan: next,
          past: nextPast,
          future: nextFuture,
          selectedId: null,
        };
      }),

    setPlanName: (name) =>
      set((state) => {
        const nextPlan: Plan = { ...state.plan, name };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
        };
      }),

    setCeilingHeight: (height) =>
      set((state) => {
        const clamped = Math.min(4.0, Math.max(2.4, Number(height.toFixed(2))));
        const nextElements = state.plan.elements.map((el) =>
          el.kind === 'light' ? { ...el, mountHeight: clamped } : el
        );
        const nextPlan: Plan = {
          ...state.plan,
          ceilingHeight: clamped,
          elements: nextElements,
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
        };
      }),

    addRoom: (room, newWalls = []) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          rooms: [...state.plan.rooms, room],
          walls: newWalls.length > 0 ? [...state.plan.walls, ...newWalls] : state.plan.walls,
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
          selectedId: room.id,
        };
      }),

    updateRoom: (id, patch) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          rooms: state.plan.rooms.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
        };
      }),

    addWall: (wall) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          walls: [...state.plan.walls, wall],
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
          selectedId: wall.id,
        };
      }),

    updateWall: (id, patch) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          walls: state.plan.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
        };
      }),

    addOpening: (opening) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          openings: [...state.plan.openings, opening],
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
          selectedId: opening.id,
        };
      }),

    updateOpening: (id, patch) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          openings: state.plan.openings.map((o) => (o.id === id ? { ...o, ...patch } : o)),
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
        };
      }),

    addElement: (element) =>
      set((state) => {
        if (element.kind === 'panel') {
          const existingPanel = state.plan.elements.find((el) => el.kind === 'panel');
          if (existingPanel) {
            const nextPlan: Plan = {
              ...state.plan,
              elements: state.plan.elements.map((el) =>
                el.id === existingPanel.id ? { ...el, pos: element.pos } : el
              ),
            };
            commitPlan(nextPlan);
            return {
              plan: nextPlan,
              past: pushHistory(state.past, state.plan),
              future: [],
              selectedId: existingPanel.id,
            };
          }
        }
        const nextPlan: Plan = {
          ...state.plan,
          elements: [...state.plan.elements, element],
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
          selectedId: element.id,
        };
      }),

    updateElement: (id, patch) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          elements: state.plan.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
        };
      }),

    moveElement: (id, pos) =>
      set((state) => {
        const nextPlan: Plan = {
          ...state.plan,
          elements: state.plan.elements.map((el) => (el.id === id ? { ...el, pos } : el)),
        };
        commitPlan(nextPlan);
        return { plan: nextPlan };
      }),

    removeById: (id) =>
      set((state) => {
        const isWall = state.plan.walls.some((w) => w.id === id);
        const nextPlan: Plan = {
          ...state.plan,
          walls: state.plan.walls.filter((w) => w.id !== id),
          rooms: state.plan.rooms.filter((r) => r.id !== id),
          openings: state.plan.openings.filter((o) => o.id !== id && (!isWall || o.wallId !== id)),
          elements: state.plan.elements.filter((el) => el.id !== id),
        };
        commitPlan(nextPlan);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
          selectedId: state.selectedId === id ? null : state.selectedId,
        };
      }),

    setUnderlay: (underlay) =>
      set((state) => {
        const nextPlan: Plan = { ...state.plan, underlay };
        commitPlan(nextPlan, true);
        return {
          plan: nextPlan,
          past: pushHistory(state.past, state.plan),
          future: [],
        };
      }),

    updateUnderlay: (patch) =>
      set((state) => {
        if (!state.plan.underlay) return state;
        const nextPlan: Plan = {
          ...state.plan,
          underlay: { ...state.plan.underlay, ...patch },
        };
        commitPlan(nextPlan);
        return { plan: nextPlan };
      }),

    setPrice: (key, value) =>
      set((state) => {
        const safeValue = Number.isFinite(value) && value >= 0 ? value : 0;
        const nextPrices: PriceMap = { ...state.prices, [key]: safeValue };
        savePricesToStorage(nextPrices);
        return { prices: nextPrices };
      }),

    resetPrices: () =>
      set(() => {
        const nextPrices = { ...DEFAULT_PRICES };
        savePricesToStorage(nextPrices);
        return { prices: nextPrices };
      }),

    setEstimateOptions: (patch) =>
      set((state) => {
        const nextOpts = { ...state.estimateOptions, ...patch };
        saveEstimateOptionsToStorage(nextOpts);
        return { estimateOptions: nextOpts };
      }),

    loadPlan: (plan) => {
      commitPlan(plan, true);
      set((s) => ({
        plan,
        past: [],
        future: [],
        selectedId: null,
        highlightedLineId: null,
        tool: 'select',
        moveUnderlayMode: false,
        planLoadNonce: s.planLoadNonce + 1,
      }));
    },

    resetPlan: () => {
      const empty = createEmptyPlan();
      commitPlan(empty, true);
      set((s) => ({
        plan: empty,
        past: pushHistory(s.past, s.plan),
        future: [],
        activeTab: '2d',
        selectedId: null,
        highlightedLineId: null,
        tool: 'select',
        moveUnderlayMode: false,
        demoAutoRotate: false,
        planLoadNonce: s.planLoadNonce + 1,
      }));
    },

    loadDemo: async () => {
      try {
        const response = await fetch('./demo-plan.json');
        if (!response.ok) return false;
        const raw: unknown = await response.json();
        const validated = validatePlan(raw);
        if (!validated) return false;
        get().loadPlan(validated);
        // Presentation Demo Mode: open 3D view with camera auto-rotation enabled
        set({ activeTab: '3d', demoAutoRotate: true });
        return true;
      } catch {
        return false;
      }
    },
  };
});
