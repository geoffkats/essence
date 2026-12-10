import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import * as math from 'mathjs';
import nerdamer from 'nerdamer';
import { parseLatexInput } from '@/src/math/casEngine';
import { ModuleId } from '@/src/data/curriculum';

export interface LabLaunchPayload {
  module: ModuleId;
  waveParams?: { amplitude: number; frequency: number; phaseRad: number };
  angleDeg?: number;
}

interface ChalkboardContextVisualsProps {
  latex: string;
  onUpdateLatex: (nextLatex: string) => void;
  onLaunchLab: (payload: LabLaunchPayload) => void;
}

export const ChalkboardContextVisuals: React.FC<ChalkboardContextVisualsProps> = ({
  latex,
  onUpdateLatex,
  onLaunchLab,
}) => {
  const [tangentX0, setTangentX0] = useState(1.0);
  const [thetaDeg, setThetaDeg] = useState(45);

  const context = useMemo(() => {
    const trimmed = latex.trim();
    if (!trimmed) return { kind: 'none' as const };

    const waveMatch = trimmed.match(
      /^y\s*=\s*([+-]?\d*\.?\d+|A)?\s*\\?(sin|cos)\s*\(\s*2\s*\\?pi\s*(?:\\cdot|\*)?\s*(\d*\.?\d+|f)?\s*x\s*([+-]\s*(?:\d*\.?\d+|\\?phi))?\s*\)/i
    );
    if (waveMatch) {
      const amp = waveMatch[1] && !Number.isNaN(Number(waveMatch[1])) ? Number(waveMatch[1]) : 1.5;
      const fn = waveMatch[2].toLowerCase() as 'sin' | 'cos';
      const freq = waveMatch[3] && !Number.isNaN(Number(waveMatch[3])) ? Number(waveMatch[3]) : 1.0;
      const rawPhi = waveMatch[4] ? waveMatch[4].replace(/\s+/g, '') : '0';
      const phi = !Number.isNaN(Number(rawPhi)) ? Number(rawPhi) : 0;
      return { kind: 'wave' as const, amp, fn, freq, phi };
    }

    const parsed = parseLatexInput(trimmed);
    if (
      parsed.isMatrix &&
      parsed.matrixRows &&
      parsed.matrixRows.length === 2 &&
      parsed.matrixRows[0].length === 2
    ) {
      return { kind: 'matrix' as const, rows: parsed.matrixRows };
    }

    if (/\\theta|e\^\{i\\theta\}|\\sin\^2/.test(trimmed)) {
      return { kind: 'unit-circle' as const };
    }

    try {
      const expr = parsed.rhsExpr;
      if (expr && !parsed.hasEquation && /\bx\b/.test(expr)) {
        const compiled = math.compile(expr);
        const testVal = compiled.evaluate({ x: 1 });
        if (typeof testVal === 'number' && Number.isFinite(testVal)) {
          const derivExpr = nerdamer(`diff(${expr}, x)`).text();
          const compiledDeriv = math.compile(derivExpr);
          return {
            kind: 'calculus' as const,
            expr,
            derivExpr,
            compiled,
            compiledDeriv,
          };
        }
      }
    } catch {
      // ignore unplottable expression
    }

    return { kind: 'none' as const };
  }, [latex]);

  if (context.kind === 'none') {
    return (
      <p className="text-xs text-slate-400 leading-relaxed py-1">
        Select or enter a function <span className="font-mono text-slate-200">f(x)</span>,
        wave equation <span className="font-mono text-slate-200">y = A sin(2πfx + φ)</span>,
        or <span className="font-mono text-slate-200">2×2 matrix</span> to couple live diagrams.
      </p>
    );
  }

  // WAVE CONTEXT
  if (context.kind === 'wave') {
    const updateWaveLatex = (amp: number, freq: number, phi: number) => {
      const sign = phi >= 0 ? '+' : '-';
      onUpdateLatex(
        `y = ${amp.toFixed(1)}\\${context.fn}(2\\pi \\cdot ${freq.toFixed(1)} x ${sign} ${Math.abs(phi).toFixed(2)})`
      );
    };

    const pts: string[] = [];
    for (let i = 0; i <= 100; i++) {
      const x = (i / 100) * 2;
      const arg = 2 * Math.PI * context.freq * x + context.phi;
      const y = context.amp * (context.fn === 'sin' ? Math.sin(arg) : Math.cos(arg));
      const sx = 10 + (x / 2) * 240;
      const sy = 52 - (y / 3.2) * 42;
      pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
    }

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-sky-400">
            Harmonic Wave Coupling
          </span>
          <button
            type="button"
            onClick={() =>
              onLaunchLab({
                module: 'wave-lab',
                waveParams: {
                  amplitude: context.amp,
                  frequency: context.freq,
                  phaseRad: context.phi,
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 transition-colors"
          >
            <span>Open in Wave Lab</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <svg viewBox="0 0 260 104" className="w-full h-24 bg-[#080A0E] border-y border-white/[0.06]">
          <line x1="10" y1="52" x2="250" y2="52" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={pts.join(' ')} />
        </svg>

        <div className="space-y-2.5">
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Amplitude A</span>
              <span className="font-mono tabular-nums text-slate-100">{context.amp.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={3.0}
              step={0.1}
              value={context.amp}
              onChange={(e) =>
                updateWaveLatex(parseFloat(e.target.value), context.freq, context.phi)
              }
              className="lab-slider"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Frequency f</span>
              <span className="font-mono tabular-nums text-slate-100">{context.freq.toFixed(1)} Hz</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={4.0}
              step={0.5}
              value={context.freq}
              onChange={(e) =>
                updateWaveLatex(context.amp, parseFloat(e.target.value), context.phi)
              }
              className="lab-slider"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Phase φ (rad)</span>
              <span className="font-mono tabular-nums text-slate-100">{context.phi.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={-3.14}
              max={3.14}
              step={0.26}
              value={context.phi}
              onChange={(e) =>
                updateWaveLatex(context.amp, context.freq, parseFloat(e.target.value))
              }
              className="lab-slider"
            />
          </label>
        </div>
      </div>
    );
  }

  // UNIT CIRCLE / EULER CONTEXT
  if (context.kind === 'unit-circle') {
    const rad = (thetaDeg * Math.PI) / 180;
    const cx = 64;
    const cy = 54;
    const r = 38;
    const px = cx + Math.cos(rad) * r;
    const py = cy - Math.sin(rad) * r;

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-sky-400">
            Unit Circle &amp; Euler Coupling
          </span>
          <button
            type="button"
            onClick={() => onLaunchLab({ module: 'unit-circle', angleDeg: thetaDeg })}
            className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 transition-colors"
          >
            <span>Open Unit Circle</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <svg viewBox="0 0 128 108" className="w-28 h-24 shrink-0 bg-[#080A0E] border border-white/[0.06]">
            <line x1="12" y1={cy} x2="116" y2={cy} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
            <line x1={cx} y1="8" x2={cx} y2="100" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(226,232,240,0.35)" strokeWidth="1.5" />
            <line x1={cx} y1={cy} x2={px} y2={py} stroke="#38bdf8" strokeWidth="2" />
            <circle cx={px} cy={py} r="4" fill="#fde047" />
          </svg>
          <div className="flex-1 space-y-1.5 text-[11px] font-mono tabular-nums">
            <div className="text-slate-100">θ = {thetaDeg}°</div>
            <div className="text-blue-400">cos θ = {Math.cos(rad).toFixed(3)}</div>
            <div className="text-emerald-400">sin θ = {Math.sin(rad).toFixed(3)}</div>
            <input
              type="range"
              min={-180}
              max={180}
              step={5}
              value={thetaDeg}
              onChange={(e) => setThetaDeg(parseInt(e.target.value, 10))}
              className="lab-slider"
            />
          </div>
        </div>
      </div>
    );
  }

  // MATRIX LINEAR TRANSFORMATION CONTEXT
  if (context.kind === 'matrix') {
    const [[a, b], [c, d]] = context.rows;
    const cx = 130;
    const cy = 72;
    const s = 14;
    const ix = cx + a * s;
    const iy = cy - c * s;
    const jx = cx + b * s;
    const jy = cy - d * s;
    const sumX = cx + (a + b) * s;
    const sumY = cy - (c + d) * s;

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-sky-400">2D Linear Transformation</span>
          <span className="font-mono tabular-nums text-slate-300">
            det = {(a * d - b * c).toFixed(2)}
          </span>
        </div>
        <svg viewBox="0 0 260 144" className="w-full h-32 bg-[#080A0E] border-y border-white/[0.06]">
          <line x1="10" y1={cy} x2="250" y2={cy} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          <line x1={cx} y1="8" x2={cx} y2="136" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          <polygon
            points={`${cx},${cy} ${ix},${iy} ${sumX},${sumY} ${jx},${jy}`}
            fill="rgba(56, 189, 248, 0.16)"
            stroke="rgba(56, 189, 248, 0.45)"
            strokeWidth="1.2"
          />
          <line x1={cx} y1={cy} x2={ix} y2={iy} stroke="#86efac" strokeWidth="2.2" />
          <circle cx={ix} cy={iy} r="3.5" fill="#86efac" />
          <line x1={cx} y1={cy} x2={jx} y2={jy} stroke="#fde047" strokeWidth="2.2" />
          <circle cx={jx} cy={jy} r="3.5" fill="#fde047" />
        </svg>
        <div className="flex justify-between text-[11px] font-mono text-slate-400">
          <span className="text-emerald-300">Aî = ({a}, {c})</span>
          <span className="text-yellow-300">Aĵ = ({b}, {d})</span>
        </div>
      </div>
    );
  }

  // CALCULUS FUNCTION & DERIVATIVE TANGENT PLOT
  const xMin = -4;
  const xMax = 4;
  const samples = 90;
  const fPts: Array<{ x: number; y: number }> = [];
  const dPts: Array<{ x: number; y: number }> = [];
  let maxAbsY = 4;

  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples;
    try {
      const y = Number(context.compiled.evaluate({ x }));
      const dy = Number(context.compiledDeriv.evaluate({ x }));
      if (Number.isFinite(y) && Math.abs(y) < 60) {
        fPts.push({ x, y });
        maxAbsY = Math.max(maxAbsY, Math.abs(y));
      }
      if (Number.isFinite(dy) && Math.abs(dy) < 60) {
        dPts.push({ x, y: dy });
        maxAbsY = Math.max(maxAbsY, Math.abs(dy));
      }
    } catch {
      // skip discontinuity
    }
  }

  const yLimit = Math.min(40, maxAbsY * 1.15);
  const toSx = (x: number) => 12 + ((x - xMin) / (xMax - xMin)) * 236;
  const toSy = (y: number) => 70 - (y / yLimit) * 56;

  let y0 = 0;
  let slope0 = 0;
  try {
    y0 = Number(context.compiled.evaluate({ x: tangentX0 }));
    slope0 = Number(context.compiledDeriv.evaluate({ x: tangentX0 }));
  } catch {
    // fallback
  }

  const tx1 = tangentX0 - 1.2;
  const tx2 = tangentX0 + 1.2;
  const ty1 = y0 + slope0 * (tx1 - tangentX0);
  const ty2 = y0 + slope0 * (tx2 - tangentX0);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-sky-400">Calculus: f(x) &amp; f&apos;(x)</span>
        <span className="font-mono tabular-nums text-yellow-300">
          f&apos;({tangentX0.toFixed(1)}) = {Number.isFinite(slope0) ? slope0.toFixed(2) : '—'}
        </span>
      </div>

      <svg viewBox="0 0 260 140" className="w-full h-32 bg-[#080A0E] border-y border-white/[0.06]">
        <line x1="12" y1="70" x2="248" y2="70" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
        <line x1="130" y1="8" x2="130" y2="132" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
        <polyline
          fill="none"
          stroke="#fde047"
          strokeWidth="1.4"
          strokeDasharray="4 3"
          points={dPts.map((p) => `${toSx(p.x).toFixed(1)},${toSy(p.y).toFixed(1)}`).join(' ')}
        />
        <polyline
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="2.2"
          points={fPts.map((p) => `${toSx(p.x).toFixed(1)},${toSy(p.y).toFixed(1)}`).join(' ')}
        />
        {Number.isFinite(y0) && Number.isFinite(slope0) && (
          <>
            <line
              x1={toSx(tx1)}
              y1={toSy(ty1)}
              x2={toSx(tx2)}
              y2={toSy(ty2)}
              stroke="#86efac"
              strokeWidth="1.8"
            />
            <circle cx={toSx(tangentX0)} cy={toSy(y0)} r="3.5" fill="#86efac" />
          </>
        )}
      </svg>

      <label className="block space-y-1">
        <div className="flex justify-between text-[11px]">
          <span className="text-slate-400">Tangent Probe x₀</span>
          <span className="font-mono tabular-nums text-slate-200">{tangentX0.toFixed(1)}</span>
        </div>
        <input
          type="range"
          min={-3}
          max={3}
          step={0.2}
          value={tangentX0}
          onChange={(e) => setTangentX0(parseFloat(e.target.value))}
          className="lab-slider"
        />
      </label>
    </div>
  );
};
