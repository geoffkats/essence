import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  buildWaveEquationTex,
  buildWaveSvgSegments,
  evaluateWave,
  WaveFunctionType,
  WaveParameters,
} from '@/src/math/trigMath';
import { animateWavePreset, stopAnimation } from '@/src/anim/trigAnimations';
import { CURRICULUM } from '@/src/data/curriculum';
import { EducationDeck } from '@/src/components/EducationDeck';
import { MathTex } from '@/src/components/MathTex';
import type { JSAnimation } from 'animejs';

interface WaveLabModuleProps {
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
  onMarkActivity: (id: string) => void;
  onAnswerChallenge: (qId: string, idx: number) => void;
  resetSignal: number;
  initialWave1?: Partial<WaveParameters>;
}

const DEFAULT_W1: WaveParameters = {
  fn: 'sin',
  amplitude: 1.5,
  frequency: 1.0,
  phaseRad: 0,
  verticalShift: 0,
};

const DEFAULT_W2: WaveParameters = {
  fn: 'cos',
  amplitude: 1.0,
  frequency: 1.0,
  phaseRad: 0,
  verticalShift: 0,
};

export const WaveLabModule: React.FC<WaveLabModuleProps> = ({
  completedActivities,
  challengeAnswers,
  onMarkActivity,
  onAnswerChallenge,
  resetSignal,
  initialWave1,
}) => {
  const [wave1, setWave1] = useState<WaveParameters>({
    ...DEFAULT_W1,
    ...initialWave1,
  });
  const [wave2, setWave2] = useState<WaveParameters>(DEFAULT_W2);
  const [showWave2, setShowWave2] = useState(true);
  const [showSum, setShowSum] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(0.35);
  const [cursorX, setCursorX] = useState(0.35);
  const [hoverX, setHoverX] = useState<number | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const anim1Ref = useRef<JSAnimation | null>(null);
  const anim2Ref = useRef<JSAnimation | null>(null);
  const w1Ref = useRef(wave1);
  const w2Ref = useRef(wave2);
  w1Ref.current = wave1;
  w2Ref.current = wave2;

  useEffect(() => {
    if (resetSignal > 0) {
      handleReset();
    }
  }, [resetSignal]);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setCursorX((prev) => (prev + speed * dt) % 2.0);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed]);

  const handleReset = () => {
    stopAnimation(anim1Ref.current);
    stopAnimation(anim2Ref.current);
    setShowWave2(true);
    setShowSum(false);
    setSpeed(0.35);
    setWave1(DEFAULT_W1);
    setWave2(DEFAULT_W2);
  };

  const applyPreset = (
    name: 'quadrature' | 'opposition' | 'octave' | 'beats'
  ) => {
    stopAnimation(anim1Ref.current);
    stopAnimation(anim2Ref.current);
    setShowWave2(true);

    if (name === 'quadrature') {
      setWave1((p) => ({ ...p, fn: 'sin' }));
      setWave2((p) => ({ ...p, fn: 'cos' }));
      anim1Ref.current = animateWavePreset(
        w1Ref.current,
        { amplitude: 1.5, frequency: 1.0, phaseRad: Math.PI / 2, verticalShift: 0 },
        500,
        (next) => setWave1((p) => ({ ...p, ...next }))
      );
      anim2Ref.current = animateWavePreset(
        w2Ref.current,
        { amplitude: 1.5, frequency: 1.0, phaseRad: 0, verticalShift: 0 },
        500,
        (next) => setWave2((p) => ({ ...p, ...next }))
      );
    } else if (name === 'opposition') {
      setWave1((p) => ({ ...p, fn: 'sin' }));
      setWave2((p) => ({ ...p, fn: 'sin' }));
      setShowSum(true);
      anim1Ref.current = animateWavePreset(
        w1Ref.current,
        { amplitude: 1.5, frequency: 1.0, phaseRad: 0, verticalShift: 0 },
        500,
        (next) => setWave1((p) => ({ ...p, ...next }))
      );
      anim2Ref.current = animateWavePreset(
        w2Ref.current,
        { amplitude: 1.5, frequency: 1.0, phaseRad: Math.PI, verticalShift: 0 },
        500,
        (next) => setWave2((p) => ({ ...p, ...next }))
      );
    } else if (name === 'octave') {
      setWave1((p) => ({ ...p, fn: 'sin' }));
      setWave2((p) => ({ ...p, fn: 'sin' }));
      setShowSum(true);
      anim1Ref.current = animateWavePreset(
        w1Ref.current,
        { amplitude: 1.5, frequency: 1.0, phaseRad: 0, verticalShift: 0 },
        500,
        (next) => setWave1((p) => ({ ...p, ...next }))
      );
      anim2Ref.current = animateWavePreset(
        w2Ref.current,
        { amplitude: 0.75, frequency: 2.0, phaseRad: 0, verticalShift: 0 },
        500,
        (next) => setWave2((p) => ({ ...p, ...next }))
      );
    } else if (name === 'beats') {
      setWave1((p) => ({ ...p, fn: 'sin' }));
      setWave2((p) => ({ ...p, fn: 'sin' }));
      setShowSum(true);
      anim1Ref.current = animateWavePreset(
        w1Ref.current,
        { amplitude: 1.0, frequency: 2.5, phaseRad: 0, verticalShift: 0 },
        500,
        (next) => setWave1((p) => ({ ...p, ...next }))
      );
      anim2Ref.current = animateWavePreset(
        w2Ref.current,
        { amplitude: 1.0, frequency: 3.0, phaseRad: 0, verticalShift: 0 },
        500,
        (next) => setWave2((p) => ({ ...p, ...next }))
      );
    }
  };

  // SVG viewport mapping: x in [0, 2] cycles, y in [-4, 4]
  const W = 860;
  const H = 360;
  const padL = 48;
  const padR = 24;
  const padT = 22;
  const padB = 36;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xMin = 0;
  const xMax = 2;
  const yMin = -4;
  const yMax = 4;

  const toSvgX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
  const toSvgY = (y: number) => padT + ((yMax - y) / (yMax - yMin)) * plotH;

  const w1Segments = buildWaveSvgSegments(wave1, xMin, xMax, 420, toSvgX, toSvgY, -4.3, 4.3);
  const w2Segments = showWave2
    ? buildWaveSvgSegments(wave2, xMin, xMax, 420, toSvgX, toSvgY, -4.3, 4.3)
    : [];

  const sumSegments = (() => {
    if (!showWave2 || !showSum || wave1.fn === 'tan' || wave2.fn === 'tan') {
      return [];
    }
    const pts: string[] = [];
    for (let i = 0; i <= 360; i++) {
      const x = xMin + ((xMax - xMin) * i) / 360;
      const y1 = evaluateWave(wave1, x) ?? 0;
      const y2 = evaluateWave(wave2, x) ?? 0;
      const ys = Math.max(-4.2, Math.min(4.2, y1 + y2));
      pts.push(`${toSvgX(x).toFixed(2)},${toSvgY(ys).toFixed(2)}`);
    }
    return [`M ${pts.join(' L ')}`];
  })();

  const probeX = hoverX ?? cursorX;
  const y1Probe = evaluateWave(wave1, probeX);
  const y2Probe = showWave2 ? evaluateWave(wave2, probeX) : null;

  const renderWaveControls = (
    title: string,
    accentClass: string,
    params: WaveParameters,
    setParams: React.Dispatch<React.SetStateAction<WaveParameters>>
  ) => (
    <div className="p-5 sm:px-8 space-y-4">
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-3">
        <h3 className={`text-sm font-medium ${accentClass}`}>{title}</h3>
        <div className="flex items-center gap-3">
          {(['sin', 'cos', 'tan'] as WaveFunctionType[]).map((fn) => (
            <button
              key={fn}
              type="button"
              onClick={() => setParams((p) => ({ ...p, fn }))}
              className={`text-xs font-mono pb-0.5 border-b transition-colors ${
                params.fn === fn
                  ? 'border-sky-400 text-slate-100'
                  : 'border-transparent text-slate-500 hover:text-slate-200'
              }`}
            >
              {fn}
            </button>
          ))}
        </div>
      </div>

      <div className="py-1 text-xs text-slate-100 overflow-x-auto">
        <MathTex tex={buildWaveEquationTex(params)} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Amplitude (A)</span>
            <span className="font-mono tabular-nums text-slate-100">
              {params.amplitude.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={3.0}
            step={0.1}
            value={params.amplitude}
            onChange={(e) =>
              setParams((p) => ({ ...p, amplitude: parseFloat(e.target.value) }))
            }
            className="lab-slider"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Frequency (f)</span>
            <span className="font-mono tabular-nums text-slate-100">
              {params.frequency.toFixed(2)} Hz
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={4.0}
            step={0.25}
            value={params.frequency}
            onChange={(e) =>
              setParams((p) => ({ ...p, frequency: parseFloat(e.target.value) }))
            }
            className="lab-slider"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Phase Shift (φ)</span>
            <span className="font-mono tabular-nums text-slate-100">
              {params.phaseRad.toFixed(2)} rad (
              {Math.round((params.phaseRad * 180) / Math.PI)}°)
            </span>
          </div>
          <input
            type="range"
            min={-Math.PI}
            max={Math.PI}
            step={Math.PI / 12}
            value={params.phaseRad}
            onChange={(e) =>
              setParams((p) => ({ ...p, phaseRad: parseFloat(e.target.value) }))
            }
            className="lab-slider"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Vertical Shift (D)</span>
            <span className="font-mono tabular-nums text-slate-100">
              {params.verticalShift.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={-2.5}
            max={2.5}
            step={0.25}
            value={params.verticalShift}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                verticalShift: parseFloat(e.target.value),
              }))
            }
            className="lab-slider"
          />
        </label>
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {/* Header Band */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            Oscilloscope &amp; Superposition · y = A fn(2πfx + φ) + D
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
            Wave Laboratory
          </h1>
        </div>
        <div className="text-xs text-slate-400">
          x in cycles [0, 2] · φ in radians (positive φ shifts waveform left)
        </div>
      </div>

      {/* Oscilloscope Instrument Bar */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0E1117]">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-white text-slate-950 transition-colors whitespace-nowrap shrink-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pause Probe' : 'Play Probe'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowWave2((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              showWave2
                ? 'border-rose-400/50 text-rose-300'
                : 'border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            Channel 2: {showWave2 ? 'Active' : 'Off'}
          </button>

          {showWave2 && wave1.fn !== 'tan' && wave2.fn !== 'tan' && (
            <button
              type="button"
              onClick={() => setShowSum((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                showSum
                  ? 'border-emerald-400/50 text-emerald-300'
                  : 'border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              y₁ + y₂: {showSum ? 'Active' : 'Off'}
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Live Probe Telemetry */}
        <div className="flex flex-wrap items-center gap-5 text-xs font-mono tabular-nums">
          <span className="text-slate-400">
            x = <span className="text-slate-100">{probeX.toFixed(3)} cyc</span>
          </span>
          <span className="text-sky-400">
            y₁ = {y1Probe === null ? 'Undef' : y1Probe.toFixed(3)}
          </span>
          {showWave2 && (
            <span className="text-rose-400">
              y₂ = {y2Probe === null ? 'Undef' : y2Probe.toFixed(3)}
            </span>
          )}
        </div>
      </div>

      {/* Full-Width Oscilloscope Plot Canvas */}
      <div className="max-w-[1520px] mx-auto bg-[#080A0E] px-4 sm:px-8 py-4 border-b border-white/[0.08]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto select-none cursor-crosshair"
          onPointerMove={(e) => {
            const svg = svgRef.current;
            if (!svg) return;
            const rect = svg.getBoundingClientRect();
            const vx = ((e.clientX - rect.left) / rect.width) * W;
            const xVal = xMin + ((vx - padL) / plotW) * (xMax - xMin);
            if (xVal >= xMin && xVal <= xMax) {
              setHoverX(xVal);
            } else {
              setHoverX(null);
            }
          }}
          onPointerLeave={() => setHoverX(null)}
        >
          <rect width={W} height={H} fill="#080A0E" />

          {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((yVal) => {
            const sy = toSvgY(yVal);
            const isZero = yVal === 0;
            return (
              <g key={yVal}>
                <line
                  x1={padL}
                  y1={sy}
                  x2={W - padR}
                  y2={sy}
                  stroke={isZero ? 'rgba(255,255,255,0.22)' : 'rgba(148, 163, 184, 0.08)'}
                  strokeWidth={isZero ? 1.3 : 1}
                />
                <text
                  x={padL - 8}
                  y={sy + 4}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="11"
                  fontFamily="IBM Plex Mono"
                >
                  {yVal}
                </text>
              </g>
            );
          })}

          {[0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((xVal) => {
            const sx = toSvgX(xVal);
            const isOrigin = xVal === 0;
            const piLabel =
              xVal === 0
                ? '0'
                : xVal === 0.5
                ? '0.5 (π)'
                : xVal === 1
                ? '1.0 (2π)'
                : xVal === 1.5
                ? '1.5 (3π)'
                : xVal === 2
                ? '2.0 (4π)'
                : '';
            return (
              <g key={xVal}>
                <line
                  x1={sx}
                  y1={padT}
                  x2={sx}
                  y2={H - padB}
                  stroke={isOrigin ? 'rgba(255,255,255,0.22)' : 'rgba(148, 163, 184, 0.08)'}
                  strokeWidth={isOrigin ? 1.3 : 1}
                />
                {piLabel && (
                  <text
                    x={sx}
                    y={H - padB + 18}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono"
                  >
                    {piLabel}
                  </text>
                )}
              </g>
            );
          })}

          {w2Segments.map((d, idx) => (
            <path
              key={`w2-${idx}`}
              d={d}
              fill="none"
              stroke="#fb7185"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
          ))}

          {sumSegments.map((d, idx) => (
            <path
              key={`sum-${idx}`}
              d={d}
              fill="none"
              stroke="#34d399"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
          ))}

          {w1Segments.map((d, idx) => (
            <path
              key={`w1-${idx}`}
              d={d}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.6"
            />
          ))}

          <line
            x1={toSvgX(probeX)}
            y1={padT}
            x2={toSvgX(probeX)}
            y2={H - padB}
            stroke="rgba(226, 232, 240, 0.3)"
            strokeDasharray="3 3"
            strokeWidth="1.2"
          />

          {y1Probe !== null && y1Probe >= -4.2 && y1Probe <= 4.2 && (
            <circle
              cx={toSvgX(probeX)}
              cy={toSvgY(y1Probe)}
              r="5"
              fill="#38bdf8"
              stroke="#080A0E"
              strokeWidth="2"
            />
          )}

          {showWave2 && y2Probe !== null && y2Probe >= -4.2 && y2Probe <= 4.2 && (
            <circle
              cx={toSvgX(probeX)}
              cy={toSvgY(y2Probe)}
              r="5"
              fill="#fb7185"
              stroke="#080A0E"
              strokeWidth="2"
            />
          )}
        </svg>

        {/* Presets & Probe Speed Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="text-slate-500">Presets</span>
            <button
              type="button"
              onClick={() => applyPreset('quadrature')}
              className="text-slate-300 hover:text-sky-400 transition-colors"
            >
              Quadrature (π/2)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('opposition')}
              className="text-slate-300 hover:text-sky-400 transition-colors"
            >
              Phase Cancellation
            </button>
            <button
              type="button"
              onClick={() => applyPreset('octave')}
              className="text-slate-300 hover:text-sky-400 transition-colors"
            >
              Harmonic Octave (2f)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('beats')}
              className="text-slate-300 hover:text-sky-400 transition-colors"
            >
              Acoustic Beats
            </button>
          </div>

          <label className="flex items-center gap-3 text-xs min-w-[210px]">
            <span className="text-slate-400 whitespace-nowrap">Probe Speed</span>
            <input
              type="range"
              min={0.1}
              max={1.2}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="lab-slider"
            />
            <span className="font-mono tabular-nums text-slate-200 w-10 text-right">
              {speed.toFixed(2)}×
            </span>
          </label>
        </div>
      </div>

      {/* Wave 1 & Wave 2 Split Parameter Deck */}
      <div className="max-w-[1520px] mx-auto bg-[#0E1117] grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        {renderWaveControls('Channel 1 · Primary Solid Sky', 'text-sky-400', wave1, setWave1)}
        {showWave2 ? (
          renderWaveControls('Channel 2 · Dashed Coral', 'text-rose-400', wave2, setWave2)
        ) : (
          <div className="p-8 flex flex-col items-center justify-center text-center gap-3">
            <p className="text-sm text-slate-400">
              Comparison Channel 2 is currently inactive.
            </p>
            <button
              type="button"
              onClick={() => setShowWave2(true)}
              className="px-3.5 py-1.5 text-xs font-medium border border-white/15 hover:border-rose-400/50 text-rose-300 transition-colors"
            >
              Enable Channel 2
            </button>
          </div>
        )}
      </div>

      <EducationDeck
        curriculum={CURRICULUM['wave-lab']}
        completedActivities={completedActivities}
        challengeAnswers={challengeAnswers}
        onRunActivity={(actId, preset) => {
          onMarkActivity(actId);
          if (preset?.preset === 'quadrature') applyPreset('quadrature');
          if (preset?.preset === 'opposition') applyPreset('opposition');
        }}
        onAnswerChallenge={onAnswerChallenge}
        onResetExperiment={handleReset}
      />
    </div>
  );
};
