import { Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { Activity, Box, Eye, Compass, Orbit, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CalcResult } from '../../core/calculate';
import { computePlanBounds } from '../../core/geometry';
import { uk } from '../../i18n/uk';
import { usePlanStore } from '../../store/usePlanStore';
import { Button } from '../common/Button';
import { Cables3D } from './Cables3D';
import { Elements3D } from './Elements3D';
import { Floors3D } from './Floors3D';
import { LayerToggles } from './LayerToggles';
import { Walls3D } from './Walls3D';

type CameraPreset = 'iso' | 'top' | 'inside';

interface CameraRigProps {
  preset: CameraPreset;
  nonce: number;
  centerX: number;
  centerZ: number;
  span: number;
  ceilingHeight: number;
  autoRotate: boolean;
}

function CameraRig({
  preset,
  nonce,
  centerX,
  centerZ,
  span,
  ceilingHeight,
  autoRotate,
}: CameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    const d = Math.max(5, span);

    if (preset === 'top') {
      camera.position.set(centerX, d * 1.55, centerZ + 0.01);
      controls?.target.set(centerX, 0, centerZ);
    } else if (preset === 'inside') {
      camera.position.set(centerX, 1.6, centerZ + Math.min(1.6, d * 0.2));
      controls?.target.set(centerX, 1.5, centerZ - 1.5);
    } else {
      camera.position.set(centerX + d * 0.85, d * 0.85, centerZ + d * 0.95);
      controls?.target.set(centerX, ceilingHeight * 0.35, centerZ);
    }

    camera.updateProjectionMatrix();
    controls?.update();
  }, [camera, ceilingHeight, centerX, centerZ, nonce, preset, span]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      autoRotate={autoRotate}
      autoRotateSpeed={1.5}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI * 0.495}
      minDistance={0.6}
      maxDistance={60}
    />
  );
}

interface Viewer3DProps {
  calcResult: CalcResult;
}

export function Viewer3D({ calcResult }: Viewer3DProps) {
  const plan = usePlanStore((s) => s.plan);
  const layers = usePlanStore((s) => s.layers);
  const demoAutoRotate = usePlanStore((s) => s.demoAutoRotate);
  const setDemoAutoRotate = usePlanStore((s) => s.setDemoAutoRotate);
  const loadDemo = usePlanStore((s) => s.loadDemo);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [cameraNonce, setCameraNonce] = useState(0);
  const [pulseEnabled, setPulseEnabled] = useState(true);

  const isEmpty =
    plan.walls.length === 0 && plan.rooms.length === 0 && plan.elements.length === 0;

  const bounds = useMemo(
    () => computePlanBounds(plan.walls, plan.rooms, plan.elements),
    [plan.walls, plan.rooms, plan.elements]
  );

  const span = Math.max(bounds.width, bounds.height);

  const triggerPreset = (preset: CameraPreset) => {
    setDemoAutoRotate(false);
    setCameraPreset(preset);
    setCameraNonce((n) => n + 1);
  };

  if (isEmpty) {
    return (
      <div className="flex min-h-[540px] flex-1 flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
          <Box className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-semibold text-white">{uk.placeholders.tab3dEmpty}</h2>
        <div className="mt-4">
          <Button variant="primary" onClick={() => void loadDemo()}>
            <Sparkles className="h-4 w-4" />
            <span>{uk.header.demo}</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-[560px] flex-1 overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 48, near: 0.1, far: 200, position: [10, 8, 12] }}
      >
        <color attach="background" args={['#090e1a']} />
        <fog attach="fog" args={['#090e1a', 26, 62]} />

        <ambientLight intensity={0.62} />
        <hemisphereLight args={['#cbd5e1', '#1e293b', 0.45]} />
        <directionalLight
          position={[bounds.centerX + 8, 14, bounds.centerY + 10]}
          intensity={1.15}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <Grid
          position={[bounds.centerX, -0.005, bounds.centerY]}
          args={[50, 50]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#1e293b"
          sectionSize={2.5}
          sectionThickness={1}
          sectionColor="#334155"
          fadeDistance={36}
          fadeStrength={1}
        />

        <Floors3D
          rooms={plan.rooms}
          ceilingHeight={plan.ceilingHeight}
          showCeiling={layers.ceiling}
        />

        <Walls3D
          walls={plan.walls}
          openings={plan.openings}
          ceilingHeight={plan.ceilingHeight}
          visible={layers.walls}
        />

        <Elements3D
          elements={plan.elements}
          lines={calcResult.lines}
          ceilingHeight={plan.ceilingHeight}
          visible={layers.elements}
        />

        <Cables3D
          lines={calcResult.lines}
          layers={layers}
          pulseEnabled={pulseEnabled}
        />

        <CameraRig
          preset={cameraPreset}
          nonce={cameraNonce}
          centerX={bounds.centerX}
          centerZ={bounds.centerY}
          span={span}
          ceilingHeight={plan.ceilingHeight}
          autoRotate={demoAutoRotate}
        />
      </Canvas>

      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => triggerPreset('top')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium backdrop-blur transition ${
            cameraPreset === 'top' && !demoAutoRotate
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-900/90 text-slate-200 ring-1 ring-slate-800 hover:bg-slate-800'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          <span>{uk.viewer3d.camTop}</span>
        </button>

        <button
          type="button"
          onClick={() => triggerPreset('iso')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium backdrop-blur transition ${
            cameraPreset === 'iso' && !demoAutoRotate
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-900/90 text-slate-200 ring-1 ring-slate-800 hover:bg-slate-800'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span>{uk.viewer3d.camIso}</span>
        </button>

        <button
          type="button"
          onClick={() => triggerPreset('inside')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium backdrop-blur transition ${
            cameraPreset === 'inside' && !demoAutoRotate
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-900/90 text-slate-200 ring-1 ring-slate-800 hover:bg-slate-800'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{uk.viewer3d.camInside}</span>
        </button>

        <button
          type="button"
          onClick={() => setDemoAutoRotate(!demoAutoRotate)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium backdrop-blur transition ${
            demoAutoRotate
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
              : 'bg-slate-900/90 text-slate-200 ring-1 ring-slate-800 hover:bg-slate-800'
          }`}
        >
          <Orbit className="h-3.5 w-3.5" />
          <span>{uk.viewer3d.autoRotate}</span>
        </button>

        <button
          type="button"
          onClick={() => setPulseEnabled((p) => !p)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium backdrop-blur transition ${
            pulseEnabled
              ? 'bg-emerald-600/80 text-white'
              : 'bg-slate-900/90 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>{uk.viewer3d.pulseAnim}</span>
        </button>
      </div>

      <div className="absolute right-3 top-3 w-52">
        <LayerToggles />
      </div>
    </div>
  );
}
