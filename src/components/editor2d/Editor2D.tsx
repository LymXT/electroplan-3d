import { Maximize2, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_MOUNT_HEIGHT_M,
  DEFAULT_WALL_THICKNESS_M,
  OPENING_DEFAULTS,
  PANEL_HEIGHT_M,
  POWER_PRESETS,
} from '../../config/norms';
import {
  collectWallVertices,
  computePlanBounds,
  dist,
  pointsEqual,
  polygonArea,
  projectPointOnSegment,
  roundTo,
  snapPoint,
  wallsMatchEdge,
} from '../../core/geometry';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { Point, Wall } from '../../types/plan';
import { formatArea, formatMeters, formatNumber } from '../../utils/format';
import { createId } from '../../utils/id';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { NumberField } from '../common/NumberField';
import { ElementsLayer } from './ElementsLayer';
import { GridLayer } from './GridLayer';
import { RoomsLayer } from './RoomsLayer';
import { Toolbar2D } from './Toolbar2D';
import { UnderlayImage } from './UnderlayImage';
import { WallsLayer } from './WallsLayer';

const MIN_ZOOM = 20;
const MAX_ZOOM = 260;

interface Editor2DProps {
  highlightedElementIds?: ReadonlySet<string>;
  cablesOverlay?: React.ReactNode;
}

export function Editor2D({ highlightedElementIds, cablesOverlay }: Editor2DProps) {
  const plan = usePlanStore((s) => s.plan);
  const tool = usePlanStore((s) => s.tool);
  const setTool = usePlanStore((s) => s.setTool);
  const selectedId = usePlanStore((s) => s.selectedId);
  const select = usePlanStore((s) => s.select);
  const activePower = usePlanStore((s) => s.activePower);
  const moveUnderlayMode = usePlanStore((s) => s.moveUnderlayMode);
  const planLoadNonce = usePlanStore((s) => s.planLoadNonce);

  const addRoom = usePlanStore((s) => s.addRoom);
  const addWall = usePlanStore((s) => s.addWall);
  const addOpening = usePlanStore((s) => s.addOpening);
  const addElement = usePlanStore((s) => s.addElement);
  const moveElement = usePlanStore((s) => s.moveElement);
  const removeById = usePlanStore((s) => s.removeById);
  const updateUnderlay = usePlanStore((s) => s.updateUnderlay);
  const pushHistorySnapshot = usePlanStore((s) => s.pushHistorySnapshot);
  const loadDemo = usePlanStore((s) => s.loadDemo);

  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState<number>(72);
  const [pan, setPan] = useState<Point>({ x: 110, y: 90 });
  const [spacePressed, setSpacePressed] = useState(false);

  const [cursorRaw, setCursorRaw] = useState<Point>({ x: 0, y: 0 });
  const [cursorSnapped, setCursorSnapped] = useState<Point>({ x: 0, y: 0 });
  const [snappedToVertex, setSnappedToVertex] = useState(false);
  const [hoverInside, setHoverInside] = useState(false);

  const [roomDraft, setRoomDraft] = useState<Point[]>([]);
  const [wallStart, setWallStart] = useState<Point | null>(null);
  const [calibStart, setCalibStart] = useState<Point | null>(null);
  const [calibModal, setCalibModal] = useState<{ measuredM: number; realM: number } | null>(null);

  const dragStateRef = useRef<
    | { kind: 'pan'; startClientX: number; startClientY: number; startPan: Point }
    | { kind: 'element'; id: string }
    | {
        kind: 'underlay';
        startClientX: number;
        startClientY: number;
        startOffset: Point;
      }
    | null
  >(null);

  const vertices = useMemo(
    () => collectWallVertices(plan.walls, plan.rooms),
    [plan.walls, plan.rooms]
  );

  const totalArea = useMemo(
    () => plan.rooms.reduce((sum, r) => sum + polygonArea(r.polygon), 0),
    [plan.rooms]
  );

  const fitView = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;

    const bounds = computePlanBounds(plan.walls, plan.rooms, plan.elements);
    const padMeters = 1.4;
    const targetW = bounds.width + padMeters * 2;
    const targetH = bounds.height + padMeters * 2;
    const nextZoom = Math.min(
      130,
      Math.max(MIN_ZOOM, Math.min(rect.width / targetW, rect.height / targetH))
    );

    setZoom(roundTo(nextZoom, 2));
    setPan({
      x: rect.width / 2 - bounds.centerX * nextZoom,
      y: rect.height / 2 - bounds.centerY * nextZoom,
    });
  }, [plan.walls, plan.rooms, plan.elements]);

  useEffect(() => {
    fitView();
    // Fit on initial mount and explicit plan reloads (Demo / Import / New)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planLoadNonce]);

  useEffect(() => {
    setRoomDraft([]);
    setWallStart(null);
    setCalibStart(null);
  }, [tool]);

  const finalizeRoom = useCallback(
    (pts: Point[]) => {
      if (pts.length < 3) return;
      const area = polygonArea(pts);
      if (area < 0.05) {
        setRoomDraft([]);
        return;
      }

      const roomIndex = plan.rooms.length + 1;
      const newRoom = {
        id: createId('room'),
        name: `${uk.defaults.roomPrefix} ${roomIndex}`,
        type: 'living' as const,
        polygon: pts,
      };

      const newWalls: Wall[] = [];
      for (let i = 0; i < pts.length; i += 1) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (dist(a, b) < 0.05) continue;
        const existsInPlan = plan.walls.some((w) => wallsMatchEdge(w, a, b));
        const existsInBatch = newWalls.some((w) => wallsMatchEdge(w, a, b));
        if (!existsInPlan && !existsInBatch) {
          newWalls.push({
            id: createId('wall'),
            a,
            b,
            thickness: DEFAULT_WALL_THICKNESS_M,
          });
        }
      }

      addRoom(newRoom, newWalls);
      setRoomDraft([]);
    },
    [addRoom, plan.rooms.length, plan.walls]
  );

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      if (e.code === 'KeyV') {
        setTool('select');
        return;
      }
      if (e.code === 'KeyR') {
        setTool('room');
        return;
      }
      if (e.code === 'KeyW') {
        setTool('wall');
        return;
      }
      if (e.code === 'KeyD') {
        setTool('door');
        return;
      }
      if (e.code === 'KeyS') {
        setTool('socket');
        return;
      }
      if (e.code === 'KeyL') {
        setTool('light');
        return;
      }
      if (e.code === 'KeyP') {
        setTool('panel');
        return;
      }

      if (e.key === 'Escape') {
        setRoomDraft([]);
        setWallStart(null);
        setCalibStart(null);
        return;
      }

      if (e.key === 'Enter' && tool === 'room' && roomDraft.length >= 3) {
        e.preventDefault();
        finalizeRoom(roomDraft);
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        removeById(selectedId);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [finalizeRoom, removeById, roomDraft, selectedId, setTool, tool]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;

      setZoom((prevZoom) => {
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prevZoom * factor));
        setPan((prevPan) => {
          const wx = (mx - prevPan.x) / prevZoom;
          const wy = (my - prevPan.y) / prevZoom;
          return {
            x: mx - wx * nextZoom,
            y: my - wy * nextZoom,
          };
        });
        return roundTo(nextZoom, 2);
      });
    };

    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, []);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): Point => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan.x, pan.y, zoom]
  );

  const previewOpening = useMemo(() => {
    if ((tool !== 'door' && tool !== 'window') || !hoverInside) return null;
    const defaults = OPENING_DEFAULTS[tool];
    let bestWall: Wall | null = null;
    let bestDist = 0.45;
    let bestOffset = 0;

    for (const wall of plan.walls) {
      const proj = projectPointOnSegment(cursorRaw, wall.a, wall.b);
      if (proj.length < defaults.width + 0.04) continue;
      if (proj.distance <= bestDist) {
        bestDist = proj.distance;
        bestWall = wall;
        const maxOffset = Math.max(0, proj.length - defaults.width);
        const margin = proj.length >= defaults.width + 0.1 ? 0.05 : 0;
        const clamped = Math.min(
          Math.max(margin, proj.distFromA - defaults.width / 2),
          Math.max(margin, maxOffset - margin)
        );
        bestOffset = roundTo(clamped, 2);
      }
    }

    if (!bestWall) return null;
    return {
      wallId: bestWall.id,
      kind: tool,
      offset: bestOffset,
      width: defaults.width,
    };
  }, [cursorRaw, hoverInside, plan.walls, tool]);

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || (e.button === 0 && spacePressed)) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStateRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPan: { ...pan },
      };
      return;
    }

    if (e.button === 0 && tool === 'select' && moveUnderlayMode && plan.underlay) {
      e.preventDefault();
      pushHistorySnapshot();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStateRef.current = {
        kind: 'underlay',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffset: { ...plan.underlay.offset },
      };
    }
  };

  const handleStartDragElement = (id: string, e: ReactPointerEvent<SVGGElement>) => {
    if (spacePressed || tool !== 'select') return;
    pushHistorySnapshot();
    svgRef.current?.setPointerCapture(e.pointerId);
    dragStateRef.current = { kind: 'element', id };
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const raw = clientToWorld(e.clientX, e.clientY);
    const snapRes = snapPoint(raw, vertices, 0.1, 0.15);
    setCursorRaw(raw);
    setCursorSnapped(snapRes.point);
    setSnappedToVertex(snapRes.snappedToVertex);

    const drag = dragStateRef.current;
    if (!drag) return;

    if (drag.kind === 'pan') {
      setPan({
        x: drag.startPan.x + (e.clientX - drag.startClientX),
        y: drag.startPan.y + (e.clientY - drag.startClientY),
      });
      return;
    }

    if (drag.kind === 'underlay') {
      const dx = (e.clientX - drag.startClientX) / zoom;
      const dy = (e.clientY - drag.startClientY) / zoom;
      updateUnderlay({
        offset: {
          x: roundTo(drag.startOffset.x + dx, 3),
          y: roundTo(drag.startOffset.y + dy, 3),
        },
      });
      return;
    }

    if (drag.kind === 'element') {
      moveElement(drag.id, snapPoint(raw, [], 0.1, 0).point);
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragStateRef.current) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragStateRef.current = null;
    }
  };

  const handleCanvasClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    if (spacePressed || e.button !== 0) return;

    const raw = clientToWorld(e.clientX, e.clientY);
    const snapped = snapPoint(raw, vertices, 0.1, 0.15).point;

    if (tool === 'select') {
      select(null);
      return;
    }

    if (tool === 'room') {
      if (roomDraft.length >= 3 && pointsEqual(snapped, roomDraft[0], 0.16)) {
        finalizeRoom(roomDraft);
        return;
      }
      if (roomDraft.length > 0 && pointsEqual(snapped, roomDraft[roomDraft.length - 1], 0.02)) {
        return;
      }
      setRoomDraft((prev) => [...prev, snapped]);
      return;
    }

    if (tool === 'wall') {
      if (!wallStart) {
        setWallStart(snapped);
      } else if (!pointsEqual(wallStart, snapped, 0.05)) {
        addWall({
          id: createId('wall'),
          a: wallStart,
          b: snapped,
          thickness: DEFAULT_WALL_THICKNESS_M,
        });
        setWallStart(null);
      }
      return;
    }

    if ((tool === 'door' || tool === 'window') && previewOpening) {
      const defaults = OPENING_DEFAULTS[tool];
      addOpening({
        id: createId('open'),
        wallId: previewOpening.wallId,
        kind: tool,
        offset: previewOpening.offset,
        width: defaults.width,
        height: defaults.height,
        sill: defaults.sill,
      });
      return;
    }

    if (tool === 'light' || tool === 'switch' || tool === 'socket' || tool === 'panel') {
      const pos = snapPoint(raw, [], 0.1, 0).point;
      const mountHeight =
        tool === 'light'
          ? plan.ceilingHeight
          : tool === 'panel'
          ? PANEL_HEIGHT_M
          : DEFAULT_MOUNT_HEIGHT_M[tool];
      addElement({
        id: createId(`el-${tool}`),
        kind: tool,
        pos,
        mountHeight,
      });
      return;
    }

    if (tool === 'power') {
      const pos = snapPoint(raw, [], 0.1, 0).point;
      const preset = POWER_PRESETS[activePower];
      addElement({
        id: createId('el-pwr'),
        kind: 'power',
        preset: activePower,
        powerW: preset.powerW,
        mountHeight: preset.mountHeight,
        pos,
      });
      return;
    }

    if (tool === 'calibrate' && plan.underlay) {
      if (!calibStart) {
        setCalibStart(raw);
      } else {
        const measured = dist(calibStart, raw);
        if (measured > 0.005) {
          setCalibModal({
            measuredM: roundTo(measured, 3),
            realM: roundTo(measured, 2) || 3,
          });
        }
        setCalibStart(null);
      }
    }
  };

  const handleDoubleClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    if (tool === 'room' && roomDraft.length >= 3) {
      e.preventDefault();
      finalizeRoom(roomDraft);
    }
  };

  const activeSegmentStart: Point | null =
    tool === 'wall'
      ? wallStart
      : tool === 'room' && roomDraft.length > 0
      ? roomDraft[roomDraft.length - 1]
      : tool === 'calibrate'
      ? calibStart
      : null;

  const activeCursorTarget = tool === 'calibrate' ? cursorRaw : cursorSnapped;
  const activeSegmentLen = activeSegmentStart ? dist(activeSegmentStart, activeCursorTarget) : null;

  const adjustZoomCenter = (factor: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setZoom((prevZoom) => {
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prevZoom * factor));
      setPan((prevPan) => {
        const wx = (cx - prevPan.x) / prevZoom;
        const wy = (cy - prevPan.y) / prevZoom;
        return { x: cx - wx * nextZoom, y: cy - wy * nextZoom };
      });
      return roundTo(nextZoom, 2);
    });
  };

  const applyCalibration = () => {
    if (!calibModal || !plan.underlay) return;
    if (calibModal.realM > 0 && calibModal.measuredM > 0) {
      const nextScale = plan.underlay.scale * (calibModal.realM / calibModal.measuredM);
      updateUnderlay({ scale: Number(nextScale.toFixed(6)) });
    }
    setCalibModal(null);
    setTool('select');
  };

  const isSelectInteractive = tool === 'select' && !spacePressed && !moveUnderlayMode;
  const isPlanEmpty =
    plan.rooms.length === 0 &&
    plan.walls.length === 0 &&
    plan.elements.length === 0 &&
    !plan.underlay;

  return (
    <div className="flex h-full min-h-[540px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
      <Toolbar2D />

      <div className="relative flex-1 overflow-hidden bg-slate-950">
        <svg
          ref={svgRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerEnter={() => setHoverInside(true)}
          onPointerLeave={() => setHoverInside(false)}
          onClick={handleCanvasClick}
          onDoubleClick={handleDoubleClick}
          className={`h-full w-full select-none ${
            spacePressed
              ? 'cursor-grab active:cursor-grabbing'
              : tool === 'select'
              ? moveUnderlayMode
                ? 'cursor-move'
                : 'cursor-default'
              : 'cursor-crosshair'
          }`}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            <UnderlayImage underlay={plan.underlay} />
            <GridLayer zoom={zoom} />

            <RoomsLayer
              rooms={plan.rooms}
              selectedId={selectedId}
              interactive={isSelectInteractive}
              zoom={zoom}
              onSelectRoom={(id) => select(id)}
            />

            {cablesOverlay}

            <WallsLayer
              walls={plan.walls}
              openings={plan.openings}
              selectedId={selectedId}
              interactive={isSelectInteractive}
              previewOpening={previewOpening}
              onSelectWall={(id) => select(id)}
              onSelectOpening={(id) => select(id)}
            />

            <ElementsLayer
              elements={plan.elements}
              selectedId={selectedId}
              highlightedIds={highlightedElementIds}
              interactive={isSelectInteractive}
              onSelectElement={(id) => select(id)}
              onStartDragElement={handleStartDragElement}
            />

            {tool === 'room' && roomDraft.length > 0 && (
              <g className="pointer-events-none">
                <polygon
                  points={[...roomDraft, cursorSnapped].map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="rgba(245, 158, 11, 0.12)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  vectorEffect="non-scaling-stroke"
                />
                {roomDraft.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === 0 && roomDraft.length >= 3 ? 0.12 : 0.07}
                    fill={idx === 0 ? '#f59e0b' : '#fde68a'}
                    stroke="#0f172a"
                    strokeWidth={1.5}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </g>
            )}

            {tool === 'wall' && wallStart && (
              <g className="pointer-events-none">
                <line
                  x1={wallStart.x}
                  y1={wallStart.y}
                  x2={cursorSnapped.x}
                  y2={cursorSnapped.y}
                  stroke="#f59e0b"
                  strokeWidth={DEFAULT_WALL_THICKNESS_M}
                  opacity={0.65}
                  strokeLinecap="square"
                />
              </g>
            )}

            {tool === 'calibrate' && calibStart && (
              <g className="pointer-events-none">
                <line
                  x1={calibStart.x}
                  y1={calibStart.y}
                  x2={cursorRaw.x}
                  y2={cursorRaw.y}
                  stroke="#38bdf8"
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={calibStart.x} cy={calibStart.y} r={0.08} fill="#38bdf8" />
                <circle cx={cursorRaw.x} cy={cursorRaw.y} r={0.08} fill="#38bdf8" />
              </g>
            )}

            {hoverInside && tool !== 'select' && tool !== 'door' && tool !== 'window' && (
              <g className="pointer-events-none">
                <circle
                  cx={activeCursorTarget.x}
                  cy={activeCursorTarget.y}
                  r={snappedToVertex ? 0.13 : 0.07}
                  fill={snappedToVertex ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.35)'}
                  stroke={snappedToVertex ? '#10b981' : '#fbbf24'}
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}
          </g>
        </svg>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <div className="rounded-lg bg-slate-900/90 px-2.5 py-1 text-xs text-slate-300 ring-1 ring-slate-800 backdrop-blur">
            <span className="text-slate-400">{uk.editor2d.totalArea}: </span>
            <span className="font-semibold text-amber-400">{formatArea(totalArea)}</span>
          </div>

          <div className="rounded-lg bg-slate-900/90 px-2.5 py-1 font-mono text-xs text-slate-300 ring-1 ring-slate-800 backdrop-blur">
            {uk.editor2d.coordsLabel}: ({formatNumber(activeCursorTarget.x, 2)};{' '}
            {formatNumber(activeCursorTarget.y, 2)}) {uk.units.m}
          </div>

          {activeSegmentLen !== null && (
            <div className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-mono text-xs font-semibold text-amber-300 ring-1 ring-amber-500/40 backdrop-blur">
              {uk.editor2d.segmentLength}: {formatMeters(activeSegmentLen, 2)}
            </div>
          )}

          {tool === 'room' && roomDraft.length >= 3 && (
            <div className="rounded-lg bg-blue-500/20 px-2.5 py-1 text-xs text-blue-200 ring-1 ring-blue-500/40 backdrop-blur">
              {uk.editor2d.closePolygonHint}
            </div>
          )}
        </div>

        {isPlanEmpty && !onboardingDismissed && (
          <div className="absolute bottom-14 left-3 z-10 max-w-md rounded-2xl border border-amber-500/30 bg-slate-900/95 p-4 text-xs text-slate-300 shadow-2xl backdrop-blur">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-amber-400">{uk.onboarding.title}</h3>
              <button
                type="button"
                onClick={() => setOnboardingDismissed(true)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <ul className="space-y-1.5 text-slate-300">
              <li>{uk.onboarding.step1}</li>
              <li>{uk.onboarding.step2}</li>
              <li>{uk.onboarding.step3}</li>
            </ul>
            <div className="mt-3 flex justify-end">
              <Button variant="primary" size="sm" onClick={() => void loadDemo()}>
                <Sparkles className="h-3.5 w-3.5" />
                <span>{uk.header.demo}</span>
              </Button>
            </div>
          </div>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-xl bg-slate-900/90 p-1.5 ring-1 ring-slate-800 backdrop-blur">
          <button
            type="button"
            title={uk.editor2d.zoomOut}
            onClick={() => adjustZoomCenter(1 / 1.2)}
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[72px] text-center font-mono text-xs text-slate-300">
            {Math.round(zoom)} {uk.editor2d.scaleUnit}
          </span>
          <button
            type="button"
            title={uk.editor2d.zoomIn}
            onClick={() => adjustZoomCenter(1.2)}
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            title={uk.editor2d.fitView}
            onClick={fitView}
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Modal
        open={calibModal !== null}
        title={uk.sidebar.calibrateModalTitle}
        onClose={() => setCalibModal(null)}
      >
        {calibModal && (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">
              {uk.sidebar.calibrateMeasured}:{' '}
              <span className="font-mono text-slate-200">{formatMeters(calibModal.measuredM)}</span>
            </p>
            <NumberField
              label={uk.sidebar.calibratePrompt}
              value={calibModal.realM}
              min={0.05}
              max={200}
              step={0.05}
              onChange={(val) => setCalibModal((prev) => (prev ? { ...prev, realM: val } : null))}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setCalibModal(null)}>
                {uk.sidebar.calibrateCancel}
              </Button>
              <Button variant="primary" onClick={applyCalibration}>
                {uk.sidebar.calibrateApply}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
