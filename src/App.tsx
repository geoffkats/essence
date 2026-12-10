import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ModuleId } from '@/src/data/curriculum';
import { OverviewModule } from '@/src/modules/OverviewModule';
import { UnitCircleModule } from '@/src/modules/UnitCircleModule';
import { RatiosModule } from '@/src/modules/RatiosModule';
import { WaveLabModule } from '@/src/modules/WaveLabModule';
import { TangentExplorerModule } from '@/src/modules/TangentExplorerModule';
import { IdentitiesModule } from '@/src/modules/IdentitiesModule';
import { ChalkboardModule } from '@/src/modules/ChalkboardModule';
import { LabLaunchPayload } from '@/src/components/ChalkboardContextVisuals';
import { WaveParameters } from '@/src/math/trigMath';

type ActiveViewId = ModuleId | 'chalkboard';

const NAV_ITEMS: Array<{ id: ActiveViewId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'unit-circle', label: 'Unit Circle' },
  { id: 'ratios', label: 'Trig Ratios' },
  { id: 'wave-lab', label: 'Wave Lab' },
  { id: 'tangent', label: 'Tangent' },
  { id: 'identities', label: 'Identities' },
  { id: 'chalkboard', label: 'Chalkboard' },
];

const STORAGE_KEY = 'triglab_progress_v1';

interface ProgressState {
  completedActivities: Record<string, boolean>;
  challengeAnswers: Record<string, number>;
}

export default function App() {
  const [activeModule, setActiveModule] = useState<ActiveViewId>('overview');
  const [resetSignal, setResetSignal] = useState(0);
  const [syncedWave1, setSyncedWave1] = useState<Partial<WaveParameters> | undefined>(undefined);
  const [syncedAngleDeg, setSyncedAngleDeg] = useState<number | undefined>(undefined);
  const [progress, setProgress] = useState<ProgressState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as ProgressState;
      }
    } catch {
      // ignore storage errors
    }
    return { completedActivities: {}, challengeAnswers: {} };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  const handleMarkActivity = (activityId: string) => {
    setProgress((prev) => ({
      ...prev,
      completedActivities: { ...prev.completedActivities, [activityId]: true },
    }));
  };

  const handleAnswerChallenge = (questionId: string, optionIndex: number) => {
    setProgress((prev) => ({
      ...prev,
      challengeAnswers: { ...prev.challengeAnswers, [questionId]: optionIndex },
    }));
  };

  const handleLaunchLab = (payload: LabLaunchPayload) => {
    if (payload.waveParams) {
      setSyncedWave1({
        amplitude: payload.waveParams.amplitude,
        frequency: payload.waveParams.frequency,
        phaseRad: payload.waveParams.phaseRad,
      });
    }
    if (payload.angleDeg !== undefined) {
      setSyncedAngleDeg(payload.angleDeg);
    }
    setActiveModule(payload.module);
  };

  return (
    <div className="min-h-screen bg-[#0B0D11] text-slate-100 flex flex-col">
      {/* Studio Top Bar: Single Row, Three Clean Zones */}
      <header className="sticky top-0 z-30 bg-[#0B0D11] border-b border-white/[0.08]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 h-12 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveModule('overview')}
            className="font-display text-base font-semibold tracking-tight text-slate-100 hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            TrigLab
          </button>

          <nav
            aria-label="Laboratory Modules"
            className="flex items-center gap-6 overflow-x-auto py-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModule(item.id)}
                  className={`relative py-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-slate-100' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-sky-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setResetSignal((s) => s + 1)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Module</span>
              <span className="sm:hidden">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Architectural Workspace */}
      <main className="flex-1 w-full">
        {activeModule === 'overview' && (
          <OverviewModule
            onSelectModule={setActiveModule}
            completedActivities={progress.completedActivities}
            challengeAnswers={progress.challengeAnswers}
            onMarkActivity={handleMarkActivity}
            onAnswerChallenge={handleAnswerChallenge}
            resetSignal={resetSignal}
          />
        )}
        {activeModule === 'unit-circle' && (
          <UnitCircleModule
            completedActivities={progress.completedActivities}
            challengeAnswers={progress.challengeAnswers}
            onMarkActivity={handleMarkActivity}
            onAnswerChallenge={handleAnswerChallenge}
            resetSignal={resetSignal}
            initialAngleDeg={syncedAngleDeg}
          />
        )}
        {activeModule === 'ratios' && (
          <RatiosModule
            completedActivities={progress.completedActivities}
            challengeAnswers={progress.challengeAnswers}
            onMarkActivity={handleMarkActivity}
            onAnswerChallenge={handleAnswerChallenge}
            resetSignal={resetSignal}
          />
        )}
        {activeModule === 'wave-lab' && (
          <WaveLabModule
            completedActivities={progress.completedActivities}
            challengeAnswers={progress.challengeAnswers}
            onMarkActivity={handleMarkActivity}
            onAnswerChallenge={handleAnswerChallenge}
            resetSignal={resetSignal}
            initialWave1={syncedWave1}
          />
        )}
        {activeModule === 'tangent' && (
          <TangentExplorerModule
            completedActivities={progress.completedActivities}
            challengeAnswers={progress.challengeAnswers}
            onMarkActivity={handleMarkActivity}
            onAnswerChallenge={handleAnswerChallenge}
            resetSignal={resetSignal}
          />
        )}
        {activeModule === 'identities' && (
          <IdentitiesModule
            completedActivities={progress.completedActivities}
            challengeAnswers={progress.challengeAnswers}
            onMarkActivity={handleMarkActivity}
            onAnswerChallenge={handleAnswerChallenge}
            resetSignal={resetSignal}
          />
        )}
        {activeModule === 'chalkboard' && (
          <ChalkboardModule
            onLaunchLab={handleLaunchLab}
            resetSignal={resetSignal}
          />
        )}
      </main>
    </div>
  );
}
