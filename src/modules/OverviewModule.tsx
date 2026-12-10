import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CURRICULUM, ModuleId } from '@/src/data/curriculum';
import { HarmonicViewport3D } from '@/src/components/HarmonicViewport3D';
import { EducationDeck } from '@/src/components/EducationDeck';
import { MathTex } from '@/src/components/MathTex';

interface OverviewModuleProps {
  onSelectModule: (module: ModuleId) => void;
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
  onMarkActivity: (id: string) => void;
  onAnswerChallenge: (qId: string, idx: number) => void;
  resetSignal: number;
}

const INSTRUMENTS: Array<{
  id: ModuleId;
  title: string;
  formula: string;
  summary: string;
}> = [
  {
    id: 'unit-circle',
    title: 'Unit Circle Simulator',
    formula: '(\\cos\\theta,\\; \\sin\\theta)',
    summary:
      'Continuous rotation over [−360°, 360°] with live orthogonal projections and exact π fractions.',
  },
  {
    id: 'ratios',
    title: 'Trigonometric Ratios',
    formula: '\\sin\\theta = \\frac{\\text{Opp}}{\\text{Hyp}}',
    summary:
      'Proportional right-triangle manipulation verifying SOH-CAH-TOA scale invariance.',
  },
  {
    id: 'wave-lab',
    title: 'Wave Laboratory',
    formula: 'y = A\\sin(2\\pi fx + \\phi) + D',
    summary:
      'Dual-channel waveform oscilloscope with superposition and real-time phase probing.',
  },
  {
    id: 'tangent',
    title: 'Tangent Explorer',
    formula: '\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}',
    summary:
      'Synchronized geometric x = 1 intercept and vertical asymptote singularity analysis.',
  },
  {
    id: 'identities',
    title: 'Trigonometric Identities',
    formula: '\\sin^2\\theta + \\cos^2\\theta = 1',
    summary:
      'Real-time LHS vs. RHS numerical verification for Pythagorean and co-function laws.',
  },
];

export const OverviewModule: React.FC<OverviewModuleProps> = ({
  onSelectModule,
  completedActivities,
  challengeAnswers,
  onMarkActivity,
  onAnswerChallenge,
  resetSignal,
}) => {
  const [freqRatio, setFreqRatio] = useState(2.0);
  const [phaseOffsetDeg, setPhaseOffsetDeg] = useState(90);
  const [amplitude, setAmplitude] = useState(1.0);

  const handleReset = () => {
    setFreqRatio(2.0);
    setPhaseOffsetDeg(90);
    setAmplitude(1.0);
  };

  useEffect(() => {
    if (resetSignal > 0) {
      handleReset();
    }
  }, [resetSignal]);

  const handleRunActivity = (
    actId: string,
    preset?: Record<string, number | string | boolean>
  ) => {
    onMarkActivity(actId);
    if (preset) {
      if (typeof preset.freqRatio === 'number') setFreqRatio(preset.freqRatio);
      if (typeof preset.phaseOffsetDeg === 'number')
        setPhaseOffsetDeg(preset.phaseOffsetDeg);
      if (typeof preset.amplitude === 'number') setAmplitude(preset.amplitude);
    }
  };

  return (
    <div className="w-full">
      {/* Unboxed Architectural Title Band */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            Spatial Trigonometry · Interactive 3D &amp; 2D Research Laboratory
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            Trigonometry Laboratory Overview
          </h1>
        </div>
        <div className="text-xs text-slate-500">
          Orbit to inspect · Scroll to zoom · Press H for controls
        </div>
      </div>

      {/* Full-Bleed Three.js 3D Stage */}
      <HarmonicViewport3D
        freqRatio={freqRatio}
        phaseOffsetDeg={phaseOffsetDeg}
        amplitude={amplitude}
        onChangeParams={(next) => {
          if (next.freqRatio !== undefined) setFreqRatio(next.freqRatio);
          if (next.phaseOffsetDeg !== undefined)
            setPhaseOffsetDeg(next.phaseOffsetDeg);
          if (next.amplitude !== undefined) setAmplitude(next.amplitude);
        }}
        onReset={handleReset}
      />

      {/* Five Instruments Architectural Strip (Hairline Divided, Zero Boxes) */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-7">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-200">
            Laboratory Instruments
          </h2>
          <span className="text-xs text-slate-500">Select a module to open</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] border-y border-white/[0.08]">
          {INSTRUMENTS.map((inst, idx) => (
            <button
              key={inst.id}
              type="button"
              onClick={() => onSelectModule(inst.id)}
              className="group text-left py-4 md:py-5 md:px-5 first:md:pl-0 last:md:pr-0 hover:bg-white/[0.02] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono tabular-nums">0{idx + 1}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-400 transition-colors" />
                </div>
                <h3 className="text-sm font-medium text-slate-100 group-hover:text-sky-300 transition-colors">
                  {inst.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-400">
                  {inst.summary}
                </p>
              </div>
              <div className="text-xs text-slate-200 overflow-hidden pt-1">
                <MathTex tex={inst.formula} />
              </div>
            </button>
          ))}
        </div>
      </div>

      <EducationDeck
        curriculum={CURRICULUM.overview}
        completedActivities={completedActivities}
        challengeAnswers={challengeAnswers}
        onRunActivity={handleRunActivity}
        onAnswerChallenge={onAnswerChallenge}
        onResetExperiment={handleReset}
      />
    </div>
  );
};
