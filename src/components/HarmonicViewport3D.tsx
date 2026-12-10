import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  CameraPresetId,
  HarmonicSceneParams,
  TrigHarmonicScene,
} from '@/src/three/TrigHarmonicScene';

interface HarmonicViewport3DProps {
  freqRatio: number;
  phaseOffsetDeg: number;
  amplitude: number;
  onChangeParams: (next: Partial<HarmonicSceneParams>) => void;
  onReset: () => void;
}

export const HarmonicViewport3D: React.FC<HarmonicViewport3DProps> = ({
  freqRatio,
  phaseOffsetDeg,
  amplitude,
  onChangeParams,
  onReset,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TrigHarmonicScene | null>(null);

  const [playing, setPlaying] = useState(true);
  const [showOrthoWaves, setShowOrthoWaves] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('isometric');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [phaseDeg, setPhaseDeg] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const initialParamsRef = useRef<HarmonicSceneParams>({
    freqRatio,
    phaseOffsetDeg,
    amplitude,
    playing,
    showOrthoWaves,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new TrigHarmonicScene(container, initialParamsRef.current, {
      onPhaseUpdate: (deg) => setPhaseDeg(deg),
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });
    sceneRef.current = engine;

    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      engine.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setParams({
      freqRatio,
      phaseOffsetDeg,
      amplitude,
      playing,
      showOrthoWaves,
    });
  }, [freqRatio, phaseOffsetDeg, amplitude, playing, showOrthoWaves]);

  const handlePresetClick = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    sceneRef.current?.setCameraPreset(preset);
  };

  const handleResetAll = () => {
    setPlaying(true);
    setShowOrthoWaves(true);
    setCameraPreset('isometric');
    sceneRef.current?.resetView();
    onReset();
  };

  return (
    <div className="relative w-full h-[540px] lg:h-[620px] bg-[#070B14] border-y border-white/[0.08] overflow-hidden">
      {/* Dedicated empty WebGL mount container */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Trigonometric Harmonic Apparatus"
      />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D11]/95 p-6 text-center">
          <div className="max-w-sm space-y-3">
            <img
              src="/assets/aistudio/image_150e7b13.png"
              alt="3D Parametric Harmonic Visualization"
              className="w-48 h-48 mx-auto object-cover border border-white/10"
            />
            <p className="text-sm text-slate-300">
              WebGL rendering paused. Restoring graphics context.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Specification Overlay (solid/rgba surface, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-6 z-10 space-y-0.5">
        <div className="text-xs font-medium text-slate-200">
          3D Harmonic Projection Apparatus
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-400">
          θ = {phaseDeg.toFixed(1)}° · Ratio {freqRatio.toFixed(1)}× · Δφ {phaseOffsetDeg}°
        </div>
      </div>

      {/* Sleek Collapsible Bottom Control Strip */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(860px,calc(100%-32px))] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 bg-[#101319]/95 border border-white/10 text-[11px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" />
              <span>Controls (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              <span>Hide (H)</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full bg-[#101319]/95 border border-white/10 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 mb-3 border-b border-white/[0.07]">
              <div className="flex flex-wrap items-center gap-4">
                {(
                  [
                    ['isometric', 'Isometric'],
                    ['front-wave', 'Front Wave'],
                    ['unit-circle', 'Unit Circle'],
                    ['top-phase', 'Top Phase'],
                  ] as Array<[CameraPresetId, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePresetClick(id)}
                    className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      cameraPreset === id
                        ? 'text-sky-400'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowOrthoWaves((v) => !v)}
                  className={`text-xs transition-colors whitespace-nowrap shrink-0 ${
                    showOrthoWaves ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Ortho Traces: {showOrthoWaves ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-100 hover:bg-white text-slate-950 transition-colors whitespace-nowrap shrink-0"
                >
                  {playing ? (
                    <>
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
                  title="Reset 3D Apparatus"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Frequency Ratio</span>
                  <span className="font-mono tabular-nums text-slate-100">
                    {freqRatio.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.5}
                  value={freqRatio}
                  onChange={(e) =>
                    onChangeParams({ freqRatio: parseFloat(e.target.value) })
                  }
                  className="lab-slider"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Phase Offset Δφ</span>
                  <span className="font-mono tabular-nums text-slate-100">
                    {phaseOffsetDeg}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={15}
                  value={phaseOffsetDeg}
                  onChange={(e) =>
                    onChangeParams({ phaseOffsetDeg: parseFloat(e.target.value) })
                  }
                  className="lab-slider"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Wave Amplitude</span>
                  <span className="font-mono tabular-nums text-slate-100">
                    {amplitude.toFixed(2)} u
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={1.4}
                  step={0.05}
                  value={amplitude}
                  onChange={(e) =>
                    onChangeParams({ amplitude: parseFloat(e.target.value) })
                  }
                  className="lab-slider"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
