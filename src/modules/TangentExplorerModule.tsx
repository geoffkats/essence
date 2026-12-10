import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import {
  buildWaveSvgSegments,
  computeTrigState,
  formatNum,
} from '@/src/math/trigMath';
import { animateScalar, stopAnimation } from '@/src/anim/trigAnimations';
import { CURRICULUM } from '@/src/data/curriculum';
import { EducationDeck } from '@/src/components/EducationDeck';
import type { JSAnimation } from 'animejs';

interface TangentExplorerModuleProps {
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
  onMarkActivity: (id: string) => void;
  onAnswerChallenge: (qId: string, idx: number) => void;
  resetSignal: number;
}

const ASYMPTOTES_DEG = [-270, -90, 90, 270];

export const TangentExplorerModule: React.FC<TangentExplorerModuleProps> = ({
  completedActivities,
  challengeAnswers,
  onMarkActivity,
  onAnswerChallenge,
  resetSignal,
}) => {
  const [angleDeg, setAngleDeg] = useState(45);
  const [playing, setPlaying] = useState(false);

  const animRef = useRef<JSAnimation | null>(null);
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
        let next = prev + 32 * dt;
        if (next > 360) next = -360;
        return next;
      });
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  const animateTo = (target: number) => {
    setPlaying(false);
    stopAnimation(animRef.current);
    const clamped = Math.max(-360, Math.min(360, target));
    animRef.current = animateScalar(angleRef.current, clamped, 420, (v) =>
      setAngleDeg(v)
    );
  };

  const handleReset = () => {
    animateTo(45);
  };

  const trig = computeTrigState(angleDeg);
  const nearAsymptote =
    trig.isTanUndefined ||
    ASYMPTOTES_DEG.some((a) => Math.abs(angleDeg - a) < 3.5);

  // Left SVG: Unit Circle + x=1 Tangent Line
  const ucCx = 140;
  const ucCy = 180;
  const ucR = 92;
  const px = ucCx + trig.cos * ucR;
  const py = ucCy - trig.sin * ucR;
  const tanYClamped =
    trig.tan !== null ? Math.max(-1.85, Math.min(1.85, trig.tan)) : null;
  const tanSvgY = tanYClamped !== null ? ucCy - tanYClamped * ucR : null;

  // Right SVG: y = tan(theta) graph across [-360, 360]
  const gW = 580;
  const gH = 360;
  const gPadL = 44;
  const gPadR = 18;
  const gPadT = 22;
  const gPadB = 34;
  const gPlotW = gW - gPadL - gPadR;
  const gPlotH = gH - gPadT - gPadB;

  const toGraphX = (deg: number) => gPadL + ((deg + 360) / 720) * gPlotW;
  const toGraphY = (yVal: number) => gPadT + ((5 - yVal) / 10) * gPlotH;

  const tanSegments = buildWaveSvgSegments(
    { fn: 'tan', amplitude: 1, frequency: 1, phaseRad: 0, verticalShift: 0 },
    -1,
    1,
    600,
    (xCycles) => toGraphX(xCycles * 360),
    (yVal) => toGraphY(yVal),
    -5.0,
    5.0
  );

  const markerOnGraphY =
    trig.tan !== null && Math.abs(trig.tan) <= 5 ? toGraphY(trig.tan) : null;

  return (
    <div className="w-full">
      {/* Header Band */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-amber-400 mb-1">
            Asymptotic Behavior &amp; Geometric Slope · y = tan(θ) = sin(θ) / cos(θ)
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
            Tangent Explorer
          </h1>
        </div>

        <div
          className={`text-xs font-mono tabular-nums ${
            trig.isTanUndefined ? 'text-amber-300' : 'text-slate-200'
          }`}
        >
          θ = {trig.deg.toFixed(1)}° · tan(θ) ={' '}
          {trig.isTanUndefined ? 'Undefined (Asymptote)' : formatNum(trig.tan, 4)}
        </div>
      </div>

      {/* Synchronized Architectural Split */}
      <div className="max-w-[1520px] mx-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        {/* Left: Unit Circle & Tangent Intercept on x = 1 */}
        <div className="lg:col-span-5 bg-[#080A0E] px-5 sm:px-8 py-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Geometric Intercept on x = 1</span>
            <span className="font-mono tabular-nums text-amber-300">
              cos(θ) = {formatNum(trig.cos, 3)}
            </span>
          </div>

          <svg viewBox="0 0 340 360" className="w-full max-w-[380px] mx-auto h-auto select-none">
            <rect width="340" height="360" fill="#080A0E" />

            <line x1="16" y1={ucCy} x2="324" y2={ucCy} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
            <line x1={ucCx} y1="16" x2={ucCx} y2="344" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />

            <line
              x1={ucCx + ucR}
              y1="14"
              x2={ucCx + ucR}
              y2="346"
              stroke="rgba(245, 158, 11, 0.35)"
              strokeDasharray="4 4"
              strokeWidth="1.4"
            />
            <text
              x={ucCx + ucR + 6}
              y="26"
              fill="#fbbf24"
              fontSize="11"
              fontFamily="IBM Plex Mono"
            >
              x = 1
            </text>

            <circle
              cx={ucCx}
              cy={ucCy}
              r={ucR}
              fill="none"
              stroke="rgba(226, 232, 240, 0.35)"
              strokeWidth="1.6"
            />

            <line
              x1={ucCx}
              y1={ucCy}
              x2={px}
              y2={py}
              stroke="#38bdf8"
              strokeWidth="2.4"
            />

            {!trig.isTanUndefined && tanSvgY !== null && (
              <>
                <line
                  x1={ucCx}
                  y1={ucCy}
                  x2={ucCx + ucR}
                  y2={tanSvgY}
                  stroke="rgba(245, 158, 11, 0.55)"
                  strokeDasharray="3 3"
                  strokeWidth="1.3"
                />
                <line
                  x1={ucCx + ucR}
                  y1={ucCy}
                  x2={ucCx + ucR}
                  y2={tanSvgY}
                  stroke="#f59e0b"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx={ucCx + ucR} cy={tanSvgY} r="5" fill="#f59e0b" />
                <text
                  x={ucCx + ucR + 9}
                  y={Math.max(36, Math.min(340, tanSvgY + 4))}
                  fill="#fcd34d"
                  fontSize="11"
                  fontFamily="IBM Plex Mono"
                  fontWeight="600"
                >
                  {formatNum(trig.tan, 2)}
                </text>
              </>
            )}

            <circle cx={px} cy={py} r="6" fill="#38bdf8" stroke="#080A0E" strokeWidth="2" />
            <circle cx={ucCx} cy={ucCy} r="3.5" fill="#e2e8f0" />
          </svg>

          <p className="text-xs leading-relaxed text-slate-400 border-t border-white/[0.06] pt-4">
            {trig.isTanUndefined ? (
              <span className="text-amber-300">
                Parallel Lines: At θ = {trig.deg.toFixed(1)}°, the vertical radius
                vector is parallel to x = 1. Since cos(θ) = 0, they never intersect
                and tan(θ) is undefined.
              </span>
            ) : (
              <span>
                The extended radius line meets x = 1 at height{' '}
                <strong className="font-mono text-amber-300">
                  y = {formatNum(trig.tan, 4)}
                </strong>
                . Angles 180° apart intersect at the exact same point.
              </span>
            )}
          </p>
        </div>

        {/* Right: Tangent Graph + Hairline-Divided Controls */}
        <div className="lg:col-span-7 bg-[#0E1117] divide-y divide-white/[0.07]">
          <div className="bg-[#080A0E] px-5 sm:px-8 py-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>y = tan(θ) over [−360°, +360°]</span>
              <span>Vertical Asymptotes at ±90°, ±270°</span>
            </div>

            <svg viewBox={`0 0 ${gW} ${gH}`} className="w-full h-auto select-none">
              <rect width={gW} height={gH} fill="#080A0E" />

              {[-4, -2, 0, 2, 4].map((yv) => {
                const sy = toGraphY(yv);
                return (
                  <g key={yv}>
                    <line
                      x1={gPadL}
                      y1={sy}
                      x2={gW - gPadR}
                      y2={sy}
                      stroke={yv === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(148, 163, 184, 0.08)'}
                      strokeWidth={yv === 0 ? 1.3 : 1}
                    />
                    <text
                      x={gPadL - 8}
                      y={sy + 4}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="11"
                      fontFamily="IBM Plex Mono"
                    >
                      {yv}
                    </text>
                  </g>
                );
              })}

              {ASYMPTOTES_DEG.map((asym) => {
                const sx = toGraphX(asym);
                const isActive = Math.abs(angleDeg - asym) < 3.5;
                return (
                  <g key={asym}>
                    <line
                      x1={sx}
                      y1={gPadT}
                      x2={sx}
                      y2={gH - gPadB}
                      stroke={isActive ? '#f59e0b' : 'rgba(245, 158, 11, 0.35)'}
                      strokeDasharray="5 4"
                      strokeWidth={isActive ? 2 : 1.2}
                    />
                    <text
                      x={sx}
                      y={gH - gPadB + 17}
                      textAnchor="middle"
                      fill="#fbbf24"
                      fontSize="10.5"
                      fontFamily="IBM Plex Mono"
                    >
                      {asym}°
                    </text>
                  </g>
                );
              })}

              {[-360, -180, 0, 180, 360].map((degTick) => {
                const sx = toGraphX(degTick);
                return (
                  <g key={degTick}>
                    <line
                      x1={sx}
                      y1={gPadT}
                      x2={sx}
                      y2={gH - gPadB}
                      stroke={degTick === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(148, 163, 184, 0.08)'}
                      strokeWidth={degTick === 0 ? 1.3 : 1}
                    />
                    <text
                      x={sx}
                      y={gH - gPadB + 17}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="10.5"
                      fontFamily="IBM Plex Mono"
                    >
                      {degTick}°
                    </text>
                  </g>
                );
              })}

              {tanSegments.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.4"
                />
              ))}

              <line
                x1={toGraphX(angleDeg)}
                y1={gPadT}
                x2={toGraphX(angleDeg)}
                y2={gH - gPadB}
                stroke="rgba(56, 189, 248, 0.5)"
                strokeWidth="1.4"
              />

              {markerOnGraphY !== null && (
                <circle
                  cx={toGraphX(angleDeg)}
                  cy={markerOnGraphY}
                  r="5.5"
                  fill="#38bdf8"
                  stroke="#080A0E"
                  strokeWidth="2"
                />
              )}
            </svg>
          </div>

          {/* Controls Band */}
          <div className="p-5 sm:px-8 space-y-4">
            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Angle θ</span>
                <span className="font-mono tabular-nums text-slate-100">
                  {angleDeg.toFixed(1)}°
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
                  stopAnimation(animRef.current);
                  setAngleDeg(parseFloat(e.target.value));
                }}
                className="lab-slider"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4">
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
                  onClick={() => animateTo(Math.round(angleDeg - 5))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-white/10 hover:border-white/25 text-slate-200 transition-colors"
                >
                  <StepBack className="w-3.5 h-3.5" />
                  <span>−5°</span>
                </button>
                <button
                  type="button"
                  onClick={() => animateTo(Math.round(angleDeg + 5))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-white/10 hover:border-white/25 text-slate-200 transition-colors"
                >
                  <span>+5°</span>
                  <StepForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {[84, 90, 96, -90, 0, 45].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => animateTo(d)}
                    className={`text-xs font-mono tabular-nums transition-colors ${
                      Math.abs(angleDeg - d) < 0.6
                        ? 'text-amber-300 font-semibold underline underline-offset-4'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {d}°
                  </button>
                ))}
              </div>
            </div>

            {nearAsymptote && (
              <p className="text-xs text-amber-300 leading-relaxed pt-2 border-t border-white/[0.06]">
                Asymptote Singularity Zone: As θ approaches ±90° or ±270°, cos(θ) → 0,
                causing |tan(θ)| → ∞ and jumping from +∞ on the left to −∞ on the right.
              </p>
            )}
          </div>
        </div>
      </div>

      <EducationDeck
        curriculum={CURRICULUM.tangent}
        completedActivities={completedActivities}
        challengeAnswers={challengeAnswers}
        onRunActivity={(actId, preset) => {
          onMarkActivity(actId);
          if (preset && typeof preset.deg === 'number') {
            animateTo(preset.deg);
          }
        }}
        onAnswerChallenge={onAnswerChallenge}
        onResetExperiment={handleReset}
      />
    </div>
  );
};
