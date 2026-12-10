import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react';
import {
  computeIdentities,
  computeTrigState,
  degToRad,
  formatNum,
} from '@/src/math/trigMath';
import { animateScalar, stopAnimation } from '@/src/anim/trigAnimations';
import { CURRICULUM } from '@/src/data/curriculum';
import { EducationDeck } from '@/src/components/EducationDeck';
import { MathTex } from '@/src/components/MathTex';
import type { JSAnimation } from 'animejs';

interface IdentitiesModuleProps {
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
  onMarkActivity: (id: string) => void;
  onAnswerChallenge: (qId: string, idx: number) => void;
  resetSignal: number;
}

export const IdentitiesModule: React.FC<IdentitiesModuleProps> = ({
  completedActivities,
  challengeAnswers,
  onMarkActivity,
  onAnswerChallenge,
  resetSignal,
}) => {
  const [angleDeg, setAngleDeg] = useState(37);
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
        let next = prev + 28 * dt;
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
    animRef.current = animateScalar(angleRef.current, target, 420, (v) =>
      setAngleDeg(v)
    );
  };

  const handleReset = () => {
    animateTo(37);
  };

  const trig = computeTrigState(angleDeg);
  const identities = computeIdentities(angleDeg);

  const cx = 140;
  const cy = 140;
  const R = 104;
  const px = cx + trig.cos * R;
  const py = cy - trig.sin * R;

  const compRad = degToRad(90 - angleDeg);
  const cpx = cx + Math.cos(compRad) * R;
  const cpy = cy - Math.sin(compRad) * R;

  const sinSq = trig.sin * trig.sin;
  const cosSq = trig.cos * trig.cos;

  return (
    <div className="w-full">
      {/* Header Band */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            Universal Identities &amp; Numerical Residual Verification
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
            Trigonometric Identities Lab
          </h1>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-300">
          θ = {angleDeg.toFixed(1)}° · 2θ = {(2 * angleDeg).toFixed(1)}° · 90°−θ ={' '}
          {(90 - angleDeg).toFixed(1)}°
        </div>
      </div>

      {/* Architectural Two-Column Workbench */}
      <div className="max-w-[1520px] mx-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        {/* Left: Symmetry Diagram, Pythagorean Bar & Sweep Controls */}
        <div className="lg:col-span-5 bg-[#080A0E] divide-y divide-white/[0.07] flex flex-col justify-between">
          <div className="px-5 sm:px-8 py-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Unit Circle Symmetry: θ vs (90° − θ)</span>
              <span className="font-mono text-sky-400">Reflection y = x</span>
            </div>

            <svg viewBox="0 0 280 280" className="w-full max-w-[290px] mx-auto select-none">
              <rect width="280" height="280" fill="#080A0E" />
              <line x1="16" y1={cy} x2="264" y2={cy} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
              <line x1={cx} y1="16" x2={cx} y2="264" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />

              <line
                x1="30"
                y1="250"
                x2="250"
                y2="30"
                stroke="rgba(148, 163, 184, 0.28)"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />

              <circle
                cx={cx}
                cy={cy}
                r={R}
                fill="none"
                stroke="rgba(226, 232, 240, 0.35)"
                strokeWidth="1.6"
              />

              <line
                x1={cx}
                y1={cy}
                x2={cpx}
                y2={cpy}
                stroke="#fb7185"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <circle cx={cpx} cy={cpy} r="5" fill="#fb7185" />

              <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#60a5fa" strokeWidth="3.5" />
              <line x1={px} y1={cy} x2={px} y2={py} stroke="#34d399" strokeWidth="3.5" />
              <line x1={cx} y1={cy} x2={px} y2={py} stroke="#e2e8f0" strokeWidth="2.2" />
              <circle cx={px} cy={py} r="6" fill="#38bdf8" stroke="#080A0E" strokeWidth="2" />
            </svg>
          </div>

          {/* Pythagorean Stacked Energy Bar */}
          <div className="px-5 sm:px-8 py-4 space-y-2 bg-[#0E1117]">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Pythagorean Balance</span>
              <span className="font-mono tabular-nums text-emerald-400">
                {sinSq.toFixed(4)} + {cosSq.toFixed(4)} = {(sinSq + cosSq).toFixed(6)}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#080A0E] overflow-hidden flex">
              <div
                style={{ width: `${sinSq * 100}%` }}
                className="bg-emerald-400 transition-[width] duration-75"
                title={`sin²(θ) = ${sinSq.toFixed(4)}`}
              />
              <div
                style={{ width: `${cosSq * 100}%` }}
                className="bg-blue-400 transition-[width] duration-75"
                title={`cos²(θ) = ${cosSq.toFixed(4)}`}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-slate-400">
              <span className="text-emerald-400">sin²(θ) = {(sinSq * 100).toFixed(1)}%</span>
              <span className="text-blue-400">cos²(θ) = {(cosSq * 100).toFixed(1)}%</span>
            </div>
          </div>

          {/* Angle Control */}
          <div className="px-5 sm:px-8 py-5 space-y-4 bg-[#0E1117]">
            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Test Angle θ</span>
                <span className="font-mono tabular-nums text-slate-100">
                  {angleDeg.toFixed(1)}°
                </span>
              </div>
              <input
                type="range"
                min={-360}
                max={360}
                step={0.5}
                value={angleDeg}
                onChange={(e) => {
                  setPlaying(false);
                  stopAnimation(animRef.current);
                  setAngleDeg(parseFloat(e.target.value));
                }}
                className="lab-slider"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-white text-slate-950 transition-colors"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Sweep θ'}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <div className="flex flex-wrap gap-x-3 gap-y-1 ml-auto">
                {[0, 30, 45, 60, 90, 135].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => animateTo(d)}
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

        {/* Right: 6 Live Identity Verification Cells in Hairline Grid */}
        <div className="lg:col-span-7 bg-[#0E1117] grid grid-cols-1 md:grid-cols-2 divide-y md:divide-x divide-white/[0.08]">
          {identities.map((ident) => (
            <div
              key={ident.id}
              className="p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-slate-100">
                    {ident.title}
                  </h3>
                  {ident.isUndefined ? (
                    <span className="text-xs font-mono text-amber-300">
                      Undefined
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  )}
                </div>

                <div className="py-1 text-xs text-sky-300 overflow-x-auto">
                  <MathTex tex={ident.formulaTex} />
                </div>

                <div className="text-xs text-slate-300 overflow-x-auto py-0.5 border-t border-white/[0.06] pt-2">
                  <MathTex tex={ident.substitutedTex} />
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                <div className="grid grid-cols-2 divide-x divide-white/[0.07] text-xs font-mono tabular-nums">
                  <div className="pr-3">
                    <span className="text-slate-500 block text-[10px]">LHS</span>
                    <span className="text-slate-100">{formatNum(ident.lhs, 5)}</span>
                  </div>
                  <div className="pl-3">
                    <span className="text-slate-500 block text-[10px]">RHS</span>
                    <span className="text-slate-100">{formatNum(ident.rhs, 5)}</span>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {ident.explanation}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <EducationDeck
        curriculum={CURRICULUM.identities}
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
