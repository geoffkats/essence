import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { computeTrigState, degToRad, formatNum } from '@/src/math/trigMath';
import {
  animateFeedbackPulse,
  animateScalar,
  stopAnimation,
} from '@/src/anim/trigAnimations';
import { CURRICULUM } from '@/src/data/curriculum';
import { EducationDeck } from '@/src/components/EducationDeck';
import { MathTex } from '@/src/components/MathTex';
import type { JSAnimation } from 'animejs';

interface UnitCircleModuleProps {
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
  onMarkActivity: (id: string) => void;
  onAnswerChallenge: (qId: string, idx: number) => void;
  resetSignal: number;
  initialAngleDeg?: number;
}

const PRESET_DEGREES = [
  -180, -90, -45, 0, 30, 45, 60, 90, 120, 135, 150, 180, 225, 270, 315, 360,
];

export const UnitCircleModule: React.FC<UnitCircleModuleProps> = ({
  completedActivities,
  challengeAnswers,
  onMarkActivity,
  onAnswerChallenge,
  resetSignal,
  initialAngleDeg,
}) => {
  const [angleDeg, setAngleDeg] = useState(initialAngleDeg ?? 45);
  const [playing, setPlaying] = useState(false);
  const [speedDegPerSec, setSpeedDegPerSec] = useState(45);
  const [showTanLine, setShowTanLine] = useState(true);
  const [dragging, setDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const pointMarkerRef = useRef<SVGCircleElement | null>(null);
  const activeAnimRef = useRef<JSAnimation | null>(null);
  const angleRef = useRef(angleDeg);
  angleRef.current = angleDeg;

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
      setAngleDeg((prev) => {
        let next = prev + speedDegPerSec * dt;
        if (next > 360) next -= 720;
        if (next < -360) next += 720;
        return next;
      });
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speedDegPerSec]);

  const trig = computeTrigState(angleDeg);

  const cx = 240;
  const cy = 240;
  const R = 155;
  const px = cx + trig.cos * R;
  const py = cy - trig.sin * R;

  const animateToAngle = (targetDeg: number) => {
    setPlaying(false);
    stopAnimation(activeAnimRef.current);
    const clamped = Math.max(-360, Math.min(360, targetDeg));
    activeAnimRef.current = animateScalar(
      angleRef.current,
      clamped,
      420,
      (val) => setAngleDeg(val),
      () => {
        animateFeedbackPulse(pointMarkerRef.current);
      }
    );
  };

  const handleReset = () => {
    animateToAngle(45);
  };

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const viewX = ((clientX - rect.left) / rect.width) * 480;
    const viewY = ((clientY - rect.top) / rect.height) * 480;
    const dx = viewX - cx;
    const dy = cy - viewY;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angleRef.current >= 180 && deg < 0) deg += 360;
    if (angleRef.current <= -180 && deg > 0) deg -= 360;
    setAngleDeg(Math.round(deg));
  };

  const buildArcPath = () => {
    if (Math.abs(angleDeg) < 0.5) return '';
    const arcR = 38;
    const clampedDeg = Math.max(-359.5, Math.min(359.5, angleDeg));
    const endRad = degToRad(clampedDeg);
    const ex = cx + arcR * Math.cos(endRad);
    const ey = cy - arcR * Math.sin(endRad);
    const largeArc = Math.abs(clampedDeg) > 180 ? 1 : 0;
    const sweep = clampedDeg > 0 ? 0 : 1;
    return `M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} ${sweep} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
  };

  const tanYClamped =
    trig.tan !== null ? Math.max(-1.45, Math.min(1.45, trig.tan)) : null;
  const tanSvgY = tanYClamped !== null ? cy - tanYClamped * R : null;

  return (
    <div className="w-full">
      {/* Header Band */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            Coordinate Geometry · Domain [−360°, +360°]
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
            Unit Circle Simulator
          </h1>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-300">
          {trig.quadrantLabel} · Ref ∠ {trig.referenceAngleDeg.toFixed(1)}°
        </div>
      </div>

      {/* Architectural Two-Column Workbench */}
      <div className="max-w-[1520px] mx-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        {/* Left: Primary Coordinate Canvas */}
        <div className="lg:col-span-7 px-5 sm:px-8 py-6 flex flex-col items-center justify-between bg-[#080A0E]">
          <div className="w-full flex items-center justify-between text-xs text-slate-400 mb-3">
            <span>Drag point P on circumference to sweep θ</span>
            <button
              type="button"
              onClick={() => setShowTanLine((v) => !v)}
              className={`text-xs transition-colors ${
                showTanLine ? 'text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tangent Axis (x = 1): {showTanLine ? 'Visible' : 'Hidden'}
            </button>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 480 480"
            className="w-full max-w-[510px] aspect-square select-none touch-none cursor-crosshair"
            onPointerDown={(e) => {
              setPlaying(false);
              stopAnimation(activeAnimRef.current);
              setDragging(true);
              (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
              updateAngleFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              updateAngleFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            <defs>
              <pattern
                id="uc-grid"
                width="38.75"
                height="38.75"
                patternUnits="userSpaceOnUse"
                x="7.5"
                y="7.5"
              >
                <path
                  d="M 38.75 0 L 0 0 0 38.75"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.08)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="480" height="480" fill="#080A0E" />
            <rect width="480" height="480" fill="url(#uc-grid)" />

            <text x="368" y="96" fill="rgba(148,163,184,0.32)" fontSize="12" fontWeight="500">
              I (+, +)
            </text>
            <text x="72" y="96" fill="rgba(148,163,184,0.32)" fontSize="12" fontWeight="500">
              II (−, +)
            </text>
            <text x="72" y="394" fill="rgba(148,163,184,0.32)" fontSize="12" fontWeight="500">
              III (−, −)
            </text>
            <text x="364" y="394" fill="rgba(148,163,184,0.32)" fontSize="12" fontWeight="500">
              IV (+, −)
            </text>

            <line x1="20" y1={cy} x2="460" y2={cy} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
            <line x1={cx} y1="20" x2={cx} y2="460" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />

            <text x={cx + R + 6} y={cy + 15} fill="#94a3b8" fontSize="11" fontFamily="IBM Plex Mono">
              1
            </text>
            <text x={cx - R - 20} y={cy + 15} fill="#94a3b8" fontSize="11" fontFamily="IBM Plex Mono">
              −1
            </text>
            <text x={cx + 7} y={cy - R - 6} fill="#94a3b8" fontSize="11" fontFamily="IBM Plex Mono">
              1
            </text>
            <text x={cx + 7} y={cy + R + 14} fill="#94a3b8" fontSize="11" fontFamily="IBM Plex Mono">
              −1
            </text>

            <circle
              cx={cx}
              cy={cy}
              r={R}
              fill="none"
              stroke="rgba(226, 232, 240, 0.35)"
              strokeWidth="1.6"
            />

            {showTanLine && (
              <>
                <line
                  x1={cx + R}
                  y1="16"
                  x2={cx + R}
                  y2="464"
                  stroke="rgba(245, 158, 11, 0.25)"
                  strokeDasharray="4 4"
                  strokeWidth="1.2"
                />
                {!trig.isTanUndefined && tanSvgY !== null && trig.tan !== null && Math.abs(trig.tan) <= 1.45 && (
                  <>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={cx + R}
                      y2={tanSvgY}
                      stroke="rgba(245, 158, 11, 0.45)"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                    <line
                      x1={cx + R}
                      y1={cy}
                      x2={cx + R}
                      y2={tanSvgY}
                      stroke="#f59e0b"
                      strokeWidth="3"
                    />
                    <circle cx={cx + R} cy={tanSvgY} r="4.5" fill="#f59e0b" />
                  </>
                )}
              </>
            )}

            {buildArcPath() && (
              <path
                d={buildArcPath()}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.8"
                strokeOpacity="0.85"
              />
            )}

            <line
              x1={cx}
              y1={cy}
              x2={px}
              y2={cy}
              stroke="#60a5fa"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <line
              x1={px}
              y1={cy}
              x2={px}
              y2={py}
              stroke="#34d399"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <line
              x1={cx}
              y1={cy}
              x2={px}
              y2={py}
              stroke="#e2e8f0"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            <circle cx={cx} cy={cy} r="3.5" fill="#e2e8f0" />
            <circle
              ref={pointMarkerRef}
              cx={px}
              cy={py}
              r="7.5"
              fill="#38bdf8"
              stroke="#080A0E"
              strokeWidth="2"
            />

            <text
              x={Math.min(365, Math.max(24, px + (trig.cos >= 0 ? 12 : -118)))}
              y={Math.min(460, Math.max(28, py + (trig.sin >= 0 ? -12 : 20)))}
              fill="#e2e8f0"
              fontSize="11.5"
              fontFamily="IBM Plex Mono"
              fontWeight="500"
            >
              ({trig.cos.toFixed(2)}, {trig.sin.toFixed(2)})
            </text>
          </svg>

          <div className="w-full flex flex-wrap items-center justify-center gap-6 pt-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-[#60a5fa] inline-block" />
              cos(θ) Horizontal
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-[#34d399] inline-block" />
              sin(θ) Vertical
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-[#e2e8f0] inline-block" />
              Radius r = 1
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-[#f59e0b] inline-block" />
              tan(θ) on x = 1
            </span>
          </div>
        </div>

        {/* Right: Unboxed Telemetry Strip & Precision Controls */}
        <div className="lg:col-span-5 bg-[#0E1117] divide-y divide-white/[0.07]">
          {/* Angle Readout Strip */}
          <div className="grid grid-cols-2 divide-x divide-white/[0.07]">
            <div className="p-5">
              <div className="text-xs text-slate-400">Angle θ (Degrees)</div>
              <div className="text-2xl font-mono font-semibold tabular-nums text-slate-100 mt-1">
                {trig.deg.toFixed(1)}°
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-400">Angle θ (Radians)</div>
              <div className="text-xl font-mono font-semibold tabular-nums text-slate-100 mt-1 flex items-baseline gap-2.5">
                <span>{trig.rad.toFixed(4)}</span>
                {trig.exactPiTex && (
                  <span className="text-xs text-sky-400 font-sans">
                    <MathTex tex={trig.exactPiTex} />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Trigonometric Ratios Strip */}
          <div className="grid grid-cols-3 divide-x divide-white/[0.07]">
            <div className="p-4 sm:p-5">
              <div className="text-xs text-emerald-400">sin(θ)</div>
              <div className="text-lg font-mono font-semibold tabular-nums text-slate-100 mt-1">
                {formatNum(trig.sin, 4)}
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-blue-400">cos(θ)</div>
              <div className="text-lg font-mono font-semibold tabular-nums text-slate-100 mt-1">
                {formatNum(trig.cos, 4)}
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-amber-400">tan(θ)</div>
              <div
                className={`font-mono font-semibold tabular-nums mt-1 ${
                  trig.isTanUndefined
                    ? 'text-xs text-amber-300 pt-1'
                    : 'text-lg text-slate-100'
                }`}
              >
                {trig.isTanUndefined ? 'Undefined' : formatNum(trig.tan, 4)}
              </div>
            </div>
          </div>

          {/* Coordinates & Asymptote Notice */}
          <div className="px-5 py-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Coordinates (cos θ, sin θ)</span>
              <span className="font-mono tabular-nums text-slate-100">
                ({formatNum(trig.cos, 4)}, {formatNum(trig.sin, 4)})
              </span>
            </div>
            {trig.isTanUndefined && (
              <p className="text-xs text-amber-300 leading-relaxed pt-1">
                ▲ Undefined Tangent: cos({trig.deg.toFixed(1)}°) = 0, so sin(θ)/cos(θ)
                involves division by zero and the terminal ray runs parallel to x = 1.
              </p>
            )}
          </div>

          {/* Slider & Playback Controls */}
          <div className="p-5 space-y-5">
            <label className="block space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Angle θ</span>
                <span className="font-mono tabular-nums text-slate-100">
                  {trig.deg.toFixed(1)}°
                </span>
              </div>
              <input
                type="range"
                min={-360}
                max={360}
                step={1}
                value={angleDeg}
                onChange={(e) => {
                  setPlaying(false);
                  stopAnimation(activeAnimRef.current);
                  setAngleDeg(parseFloat(e.target.value));
                }}
                className="lab-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500">
                <span>−360°</span>
                <span>−180°</span>
                <span>0°</span>
                <span>180°</span>
                <span>360°</span>
              </div>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-white text-slate-950 transition-colors whitespace-nowrap shrink-0"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={() => animateToAngle(Math.round(angleDeg - 15))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-white/10 hover:border-white/25 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <StepBack className="w-3.5 h-3.5" />
                <span>−15°</span>
              </button>

              <button
                type="button"
                onClick={() => animateToAngle(Math.round(angleDeg + 15))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-white/10 hover:border-white/25 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <span>+15°</span>
                <StepForward className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Sweep Speed</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {speedDegPerSec}° / s
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={120}
                step={5}
                value={speedDegPerSec}
                onChange={(e) => setSpeedDegPerSec(parseInt(e.target.value, 10))}
                className="lab-slider"
              />
            </label>
          </div>

          {/* Special Reference Angles Strip */}
          <div className="p-5 space-y-2.5">
            <div className="text-xs text-slate-400">Reference Angles</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5">
              {PRESET_DEGREES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => animateToAngle(d)}
                  className={`text-xs font-mono tabular-nums transition-colors ${
                    Math.abs(angleDeg - d) < 0.6
                      ? 'text-sky-400 font-semibold underline underline-offset-4'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {d}°
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <EducationDeck
        curriculum={CURRICULUM['unit-circle']}
        completedActivities={completedActivities}
        challengeAnswers={challengeAnswers}
        onRunActivity={(actId, preset) => {
          onMarkActivity(actId);
          if (preset && typeof preset.deg === 'number') {
            animateToAngle(preset.deg);
          }
        }}
        onAnswerChallenge={onAnswerChallenge}
        onResetExperiment={handleReset}
      />
    </div>
  );
};
