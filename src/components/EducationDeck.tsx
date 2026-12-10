import React, { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { ModuleCurriculum } from '@/src/data/curriculum';
import { MathTex } from '@/src/components/MathTex';

interface EducationDeckProps {
  curriculum: ModuleCurriculum;
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
  onRunActivity: (
    activityId: string,
    presetParams?: Record<string, number | string | boolean>
  ) => void;
  onAnswerChallenge: (questionId: string, optionIndex: number) => void;
  onResetExperiment: () => void;
}

export const EducationDeck: React.FC<EducationDeckProps> = ({
  curriculum,
  completedActivities,
  challengeAnswers,
  onRunActivity,
  onAnswerChallenge,
  onResetExperiment,
}) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'activities' | 'challenge'>('guide');

  const solvedCount = curriculum.challenges.filter(
    (q) => challengeAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <section
      aria-label="Educational Guide and Challenges"
      className="border-t border-white/[0.08] bg-[#0B0D11]"
    >
      {/* Clean Underline Tab Strip */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`relative py-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'guide'
                ? 'text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Concepts &amp; Objectives
            {activeTab === 'guide' && (
              <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-sky-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activities')}
            className={`relative py-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'activities'
                ? 'text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Guided Activities ({curriculum.activities.length})
            {activeTab === 'activities' && (
              <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-sky-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('challenge')}
            className={`relative py-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'challenge'
                ? 'text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Challenge ({solvedCount}/{curriculum.challenges.length})
            {activeTab === 'challenge' && (
              <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-sky-400" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onResetExperiment}
          className="inline-flex items-center gap-1.5 py-2 text-xs text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Experiment</span>
        </button>
      </div>

      {/* Unboxed Editorial Content */}
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 py-6">
        {activeTab === 'guide' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-sm leading-relaxed text-slate-300 max-w-2xl">
                {curriculum.conceptSummary}
              </p>
              <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-baseline gap-4">
                <span className="text-xs text-slate-500">Key Relation</span>
                <div className="text-slate-100 text-sm">
                  <MathTex tex={curriculum.keyFormulaTex} />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-xs font-medium text-slate-400">
                Learning Objectives
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {curriculum.objectives.map((obj, idx) => (
                  <li
                    key={idx}
                    className="py-2 flex items-start gap-3 text-xs sm:text-sm text-slate-300 leading-snug"
                  >
                    <span className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                      0{idx + 1}
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'activities' && (
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
            {curriculum.activities.map((act, index) => {
              const done = Boolean(completedActivities[act.id]);
              return (
                <div
                  key={act.id}
                  className="py-4 md:py-0 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Activity 0{index + 1}</span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <Check className="w-3 h-3" />
                          Tested
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-medium text-slate-100">
                      {act.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-400">
                      {act.instruction}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.05]">
                    <span className="text-[11px] font-mono text-slate-400 truncate">
                      {act.targetDescription}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRunActivity(act.id, act.presetParams)}
                      className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
                    >
                      Load Setup →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'challenge' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {curriculum.challenges.map((q, qIdx) => {
              const selected = challengeAnswers[q.id];
              const hasAnswered = selected !== undefined;
              const isCorrect = selected === q.correctIndex;

              return (
                <div key={q.id} className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Question 0{qIdx + 1}</span>
                    {hasAnswered && (
                      <span
                        className={
                          isCorrect ? 'text-emerald-400' : 'text-amber-400'
                        }
                      >
                        {isCorrect ? 'Verified Correct' : 'Try Another Option'}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-medium text-slate-100 leading-snug">
                    {q.prompt}
                  </p>

                  <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = selected === optIdx;
                      const isAnswer = optIdx === q.correctIndex;
                      let stateText = 'text-slate-300 hover:text-slate-100 hover:bg-white/[0.02]';
                      if (isChosen && isAnswer) {
                        stateText = 'bg-emerald-500/10 text-emerald-300';
                      } else if (isChosen && !isAnswer) {
                        stateText = 'bg-rose-500/10 text-rose-300';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => onAnswerChallenge(q.id, optIdx)}
                          className={`w-full text-left px-2 py-2.5 text-xs transition-colors flex items-center gap-3 ${stateText}`}
                        >
                          <span className="font-mono text-slate-500 shrink-0">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {hasAnswered && isCorrect && (
                    <p className="text-xs leading-relaxed text-emerald-300/90 pt-1">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
