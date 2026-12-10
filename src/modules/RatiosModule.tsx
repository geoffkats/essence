import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { computeRightTriangle } from '@/src/math/trigMath';
import { animatePair, stopAnimation } from '@/src/anim/trigAnimations';
import { CURRICULUM } from '@/src/data/curriculum';
import { EducationDeck } from '@/src/components/EducationDeck';
import { MathTex } from '@/src/components/MathTex';
import type { JSAnimation } from 'animejs';

interface RatiosModuleProps {
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
  onMarkActivity: (id: string) => void;
  onAnswerChallenge: (qId: string, idx: number) => void;
  resetSignal: number;
}

const TRIANGLE_PRESETS = [
  { label: '3-4-5', angleDeg: 36.87, hypotenuse: 5 },
  { label: '5-12-13', angleDeg: 22.62, hypotenuse: 13 },
  { label: '30°-60°-90°', angleDeg: 30, hypotenuse: 10 },
  { label: '45°-45°-90°', angleDeg: 45, hypotenuse: 8 },
  { label: '60°-30°-90°', angleDeg: 60, hypotenuse: 10 },
];

export const RatiosModule: React.FC<RatiosModuleProps> = ({
  completedActivities,
  challengeAnswers,
  onMarkActivity,
  onAnswerChallenge,
  resetSignal,
}) => {
  const [angleDeg, setAngleDeg] = useState(36.87);
  const [hypotenuse, setHypotenuse] = useState(10);
  const [draggingTop, setDraggingTop] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const animRef = useRef<JSAnimation | null>(null);
  const stateRef = useRef({ angleDeg, hypotenuse });
  stateRef.current = { angleDeg, hypotenuse };

  useEffect(() => {
    if (resetSignal > 0) {
      handleReset();
    }
  }, [resetSignal]);

  const tri = computeRightTriangle(angleDeg, hypotenuse);

  const animateTo = (targetAngle: number, targetHyp: number) => {
    stopAnimation(animRef.current);
    animRef.current = animatePair(
      stateRef.current.angleDeg,
      targetAngle,
      stateRef.current.hypotenuse,
      targetHyp,
      480,
      (a, b) => {
        setAngleDeg(a);
        setHypotenuse(b);
      }
    );
  };

  const handleReset = () => {
    animateTo(36.87, 10);
  };

  const ax = 72;
  const ay = 330;
  const scale = 23;
  const bx = ax + tri.adjacent * scale;
  const by = ay;
  const cx = bx;
  const cy = ay - tri.opposite * scale;

  const handlePointerUpdate = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * 500;
    const vy = ((clientY - rect.top) / rect.height) * 390;
    const dx = Math.max(24, vx - ax);
    const dy = Math.max(24, ay - vy);
    const rawHyp = Math.sqrt(dx * dx + dy * dy) / scale;
    const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
    setHypotenuse(Math.round(Math.max(2, Math.min(15, rawHyp)) * 10) / 10);
    setAngleDeg(Math.round(Math.max(5, Math.min(85, rawAngle)) * 10) / 10);
  };

  const arcR = 36;
  const arcEndX = ax + arcR * Math.cos(tri.angleRad);
  const arcEndY = ay - arcR * Math.sin(tri.angleRad);

  return (
    <div className="w-full">
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            Right-Triangle Geometry · SOH-CAH-TOA Proportions
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
            Trigonometric Ratios Simulator
          </h1>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-300">
          ∠A = {tri.angleDeg.toFixed(1)}° · ∠C = {tri.complementDeg.toFixed(1)}° · ∠B = 90.0°
        </div>
      </div>

      <div className="max-w-[1520px] mx-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        {/* Left: Interactive Right Triangle SVG */}
        <div className="lg:col-span-7 px-5 sm:px-8 py-6 bg-[#080A0E] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Drag vertex C directly to test angle &amp; scale invariance</span>
            <span className="font-mono text-slate-500">1 unit = 23 px</span>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 500 390"
            className="w-full aspect-[500/390] select-none touch-none cursor-crosshair"
            onPointerDown={(e) => {
              stopAnimation(animRef.current);
              setDraggingTop(true);
              (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
              handlePointerUpdate(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingTop) return;
              handlePointerUpdate(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDraggingTop(false)}
            onPointerCancel={() => setDraggingTop(false)}
          >
            <defs>
              <pattern id="rat-grid" width="23" height="23" patternUnits="userSpaceOnUse" x="72" y="8">
                <path
                  d="M 23 0 L 0 0 0 23"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.08)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="500" height="390" fill="#080A0E" />
            <rect width="500" height="390" fill="url(#rat-grid)" />

            <polygon
              points={`${ax},${ay} ${bx},${by} ${cx},${cy}`}
              fill="rgba(56, 189, 248, 0.06)"
            />

            <rect
              x={bx - 16}
              y={by - 16}
              width="16"
              height="16"
              fill="none"
              stroke="rgba(226, 232, 240, 0.45)"
              strokeWidth="1.2"
            />

            <path
              d={`M ${ax + arcR} ${ay} A ${arcR} ${arcR} 0 0 0 ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <text
              x={ax + arcR + 10}
              y={ay - 10}
              fill="#38bdf8"
              fontSize="12"
              fontFamily="IBM Plex Mono"
              fontWeight="500"
            >
              θ = {tri.angleDeg.toFixed(1)}°
            </text>

            <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#60a5fa" strokeWidth="3.5" strokeLinecap="round" />
            <line x1={bx} y1={by} x2={cx} y2={cy} stroke="#34d399" strokeWidth="3.5" strokeLinecap="round" />
            <line x1={ax} y1={ay} x2={cx} y2={cy} stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />

            <text x={(ax + bx) / 2} y={ay + 22} textAnchor="middle" fill="#93c5fd" fontSize="12" fontFamily="IBM Plex Mono">
              Adj = {tri.adjacent.toFixed(2)}
            </text>
            <text x={bx + 12} y={(by + cy) / 2} textAnchor="start" fill="#6ee7b7" fontSize="12" fontFamily="IBM Plex Mono">
              Opp = {tri.opposite.toFixed(2)}
            </text>
            <text x={(ax + cx) / 2 - 14} y={(ay + cy) / 2 - 10} textAnchor="end" fill="#e2e8f0" fontSize="12" fontFamily="IBM Plex Mono">
              Hyp = {tri.hypotenuse.toFixed(2)}
            </text>

            <circle cx={ax} cy={ay} r="4.5" fill="#e2e8f0" />
            <text x={ax - 16} y={ay + 4} fill="#94a3b8" fontSize="12">A</text>
            <circle cx={bx} cy={by} r="4.5" fill="#e2e8f0" />
            <text x={bx + 10} y={by + 16} fill="#94a3b8" fontSize="12">B</text>
            <circle cx={cx} cy={cy} r="8" fill="#38bdf8" stroke="#080A0E" strokeWidth="2" />
            <text x={cx + 12} y={cy - 8} fill="#7dd3fc" fontSize="12">C</text>
          </svg>

          <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">Pythagorean Verification</span>
            <span className="font-mono tabular-nums text-slate-200">
              {tri.opposite.toFixed(2)}² + {tri.adjacent.toFixed(2)}² ={' '}
              <span className="text-emerald-400">{tri.pythagoreanSum.toFixed(2)}</span>{' '}
              = {tri.hypotenuse.toFixed(2)}² ({tri.hypotenuseSquared.toFixed(2)})
            </span>
          </div>
        </div>

        {/* Right: Parameters & SOH-CAH-TOA Formulas */}
        <div className="lg:col-span-5 bg-[#0E1117] divide-y divide-white/[0.07]">
          <div className="p-5 space-y-5">
            <label className="block space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Acute Angle θ</span>
                <span className="font-mono tabular-nums text-slate-100">
                  {tri.angleDeg.toFixed(1)}°
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={85}
                step={0.5}
                value={angleDeg}
                onChange={(e) => {
                  stopAnimation(animRef.current);
                  setAngleDeg(parseFloat(e.target.value));
                }}
                className="lab-slider"
              />
            </label>

            <label className="block space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Hypotenuse Length (c)</span>
                <span className="font-mono tabular-nums text-slate-100">
                  {tri.hypotenuse.toFixed(1)} units
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                step={0.5}
                value={hypotenuse}
                onChange={(e) => {
                  stopAnimation(animRef.current);
                  setHypotenuse(parseFloat(e.target.value));
                }}
                className="lab-slider"
              />
            </label>

            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Triangle Presets</span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-100"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {TRIANGLE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => animateTo(p.angleDeg, p.hypotenuse)}
                    className="text-xs font-mono text-slate-300 hover:text-sky-400 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SOH-CAH-TOA Live Equations */}
          <div className="divide-y divide-white/[0.06]">
            <div className="p-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-medium">SOH · Sine</span>
                <span className="font-mono tabular-nums text-slate-100 font-semibold">
                  {tri.sin.toFixed(4)}
                </span>
              </div>
              <div className="text-xs text-slate-200 overflow-x-auto">
                <MathTex
                  tex={`\\sin(${tri.angleDeg.toFixed(1)}^\\circ) = \\frac{\\text{Opp}}{\\text{Hyp}} = \\frac{${tri.opposite.toFixed(2)}}{${tri.hypotenuse.toFixed(2)}} = ${tri.sin.toFixed(4)}`}
                />
              </div>
            </div>

            <div className="p-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-blue-400 font-medium">CAH · Cosine</span>
                <span className="font-mono tabular-nums text-slate-100 font-semibold">
                  {tri.cos.toFixed(4)}
                </span>
              </div>
              <div className="text-xs text-slate-200 overflow-x-auto">
                <MathTex
                  tex={`\\cos(${tri.angleDeg.toFixed(1)}^\\circ) = \\frac{\\text{Adj}}{\\text{Hyp}} = \\frac{${tri.adjacent.toFixed(2)}}{${tri.hypotenuse.toFixed(2)}} = ${tri.cos.toFixed(4)}`}
                />
              </div>
            </div>

            <div className="p-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-amber-400 font-medium">TOA · Tangent</span>
                <span className="font-mono tabular-nums text-slate-100 font-semibold">
                  {tri.tan.toFixed(4)}
                </span>
              </div>
              <div className="text-xs text-slate-200 overflow-x-auto">
                <MathTex
                  tex={`\\tan(${tri.angleDeg.toFixed(1)}^\\circ) = \\frac{\\text{Opp}}{\\text{Adj}} = \\frac{${tri.opposite.toFixed(2)}}{${tri.adjacent.toFixed(2)}} = ${tri.tan.toFixed(4)}`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <EducationDeck
        curriculum={CURRICULUM.ratios}
        completedActivities={completedActivities}
        challengeAnswers={challengeAnswers}
        onRunActivity={(actId, preset) => {
          onMarkActivity(actId);
          if (
            preset &&
            typeof preset.angleDeg === 'number' &&
            typeof preset.hypotenuse === 'number'
          ) {
            animateTo(preset.angleDeg, preset.hypotenuse);
          }
        }}
        onAnswerChallenge={onAnswerChallenge}
        onResetExperiment={handleReset}
      />
    </div>
  );
};
