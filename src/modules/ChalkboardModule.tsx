import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  Highlighter,
  MousePointer,
  Pause,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  EQUATION_LIBRARY,
  LIBRARY_CATEGORIES,
  LibraryCategory,
  LibraryEquation,
} from '@/src/data/equationLibrary';
import { CasOperation, CasResult, runCasOperation } from '@/src/math/casEngine';
import {
  animateBoardLineByLine,
  animateChalkErase,
  animateEquationChalkWrite,
  CHALK_COLORS,
  ChalkColorId,
  spawnChalkDust,
} from '@/src/anim/chalkAnimator';
import { MathTex } from '@/src/components/MathTex';
import { MathLiveInput, MathLiveInputHandle } from '@/src/components/MathLiveInput';
import {
  ChalkboardContextVisuals,
  LabLaunchPayload,
} from '@/src/components/ChalkboardContextVisuals';
import type { Timeline } from 'animejs';

export type BoardTool = 'select' | 'pen' | 'eraser';
export type BoardSurface = 'green' | 'black';
type DrawerTab = 'compose' | 'library' | 'solve';

export interface ChalkEquationItem {
  id: string;
  latex: string;
  note?: string;
  color: ChalkColorId;
  highlighted: boolean;
  x: number;
  y: number;
  scale: number;
}

export interface FreehandStroke {
  id: string;
  color: ChalkColorId;
  points: Array<{ x: number; y: number }>;
}

interface BoardSnapshot {
  equations: ChalkEquationItem[];
  strokes: FreehandStroke[];
}

interface ChalkboardModuleProps {
  onLaunchLab: (payload: LabLaunchPayload) => void;
  resetSignal: number;
}

const BOARD_STORAGE_KEY = 'triglab_chalkboard_v1';

const INITIAL_EQUATIONS: ChalkEquationItem[] = [
  {
    id: 'eq-init-1',
    latex: 'f(x) = x^3 + 4x^2 - 5x + 7',
    note: 'Polynomial Function',
    color: 'white',
    highlighted: false,
    x: 56,
    y: 78,
    scale: 1.15,
  },
  {
    id: 'eq-init-2',
    latex: 'y = 1.5\\sin(2\\pi \\cdot 1.0 x + 0.0)',
    note: 'Harmonic Wave',
    color: 'blue',
    highlighted: false,
    x: 56,
    y: 186,
    scale: 1.08,
  },
  {
    id: 'eq-init-3',
    latex: '-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2} + V(x)\\psi(x) = E\\psi(x)',
    note: 'Quantum Stationary State',
    color: 'yellow',
    highlighted: true,
    x: 56,
    y: 294,
    scale: 1.05,
  },
];

const ESSENTIAL_SYMBOLS: Array<{ label: string; latex: string; title: string }> = [
  { label: 'a/b', latex: '\\frac{#?}{#?}', title: 'Fraction' },
  { label: '√', latex: '\\sqrt{#?}', title: 'Square root' },
  { label: 'xⁿ', latex: '^{#?}', title: 'Exponent' },
  { label: '∑', latex: '\\sum_{n=0}^{\\infty} ', title: 'Summation' },
  { label: '∫', latex: '\\int {#?} \\, dx', title: 'Integral' },
  { label: 'lim', latex: '\\lim_{x \\to 0} ', title: 'Limit' },
  { label: '∂/∂x', latex: '\\frac{\\partial #?}{\\partial x}', title: 'Partial derivative' },
  { label: '[A]', latex: '\\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix}', title: '2×2 Matrix' },
  { label: 'θ', latex: '\\theta', title: 'Theta' },
  { label: 'π', latex: '\\pi', title: 'Pi' },
  { label: 'ψ', latex: '\\psi', title: 'Psi' },
  { label: '∞', latex: '\\infty', title: 'Infinity' },
];

export const ChalkboardModule: React.FC<ChalkboardModuleProps> = ({
  onLaunchLab,
  resetSignal,
}) => {
  // Single optional overlay drawer — closed by default so the chalkboard takes center stage
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('compose');

  // Library filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LibraryCategory | 'All'>('All');

  // Chalkboard state & undo history
  const [equations, setEquations] = useState<ChalkEquationItem[]>(() => {
    try {
      const saved = localStorage.getItem(BOARD_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BoardSnapshot;
        if (Array.isArray(parsed.equations) && parsed.equations.length > 0) {
          return parsed.equations;
        }
      }
    } catch {
      // fallback
    }
    return INITIAL_EQUATIONS;
  });
  const [strokes, setStrokes] = useState<FreehandStroke[]>(() => {
    try {
      const saved = localStorage.getItem(BOARD_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BoardSnapshot;
        if (Array.isArray(parsed.strokes)) return parsed.strokes;
      }
    } catch {
      // fallback
    }
    return [];
  });
  const [undoStack, setUndoStack] = useState<BoardSnapshot[]>([]);

  // Active selection & editing
  const [selectedId, setSelectedId] = useState<string>(equations[0]?.id ?? '');
  const [editorLatex, setEditorLatex] = useState<string>(
    equations[0]?.latex ?? 'f(x) = x^3 + 4x^2 - 5x + 7'
  );
  const [editorMode, setEditorMode] = useState<'visual' | 'latex'>('visual');

  // Chalkboard tools
  const [tool, setTool] = useState<BoardTool>('select');
  const [activeChalkColor, setActiveChalkColor] = useState<ChalkColorId>('white');
  const [boardSurface, setBoardSurface] = useState<BoardSurface>('green');
  const [writingSpeed, setWritingSpeed] = useState(1.1);

  // Animation playback state
  const [isWritingAnim, setIsWritingAnim] = useState(false);
  const [isAnimPaused, setIsAnimPaused] = useState(false);

  // CAS state
  const [casVar, setCasVar] = useState('x');
  const [evalPoint, setEvalPoint] = useState(2);
  const [casResult, setCasResult] = useState<CasResult | null>(null);

  // Refs
  const boardRef = useRef<HTMLDivElement | null>(null);
  const dustLayerRef = useRef<HTMLDivElement | null>(null);
  const eqDomRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const mathLiveRef = useRef<MathLiveInputHandle | null>(null);
  const activeTimelineRef = useRef<Timeline | null>(null);
  const dragStateRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const drawingStrokeRef = useRef<FreehandStroke | null>(null);
  const [liveStroke, setLiveStroke] = useState<FreehandStroke | null>(null);

  // Auto-persist chalkboard silently
  useEffect(() => {
    try {
      localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify({ equations, strokes }));
    } catch {
      // ignore storage quota errors
    }
  }, [equations, strokes]);

  const pushHistory = useCallback(
    (nextEqs: ChalkEquationItem[], nextStrokes: FreehandStroke[]) => {
      setUndoStack((prev) => [
        ...prev.slice(-24),
        {
          equations: JSON.parse(JSON.stringify(equations)),
          strokes: JSON.parse(JSON.stringify(strokes)),
        },
      ]);
      setEquations(nextEqs);
      setStrokes(nextStrokes);
    },
    [equations, strokes]
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setEquations(prev.equations);
    setStrokes(prev.strokes);
  };

  const openDrawer = (tab: DrawerTab) => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const selectEquation = (item: ChalkEquationItem) => {
    setSelectedId(item.id);
    setEditorLatex(item.latex);
  };

  useEffect(() => {
    if (resetSignal > 0) {
      activeTimelineRef.current?.pause();
      setIsWritingAnim(false);
      setIsAnimPaused(false);
      setEquations(INITIAL_EQUATIONS);
      setStrokes([]);
      setSelectedId(INITIAL_EQUATIONS[0].id);
      setEditorLatex(INITIAL_EQUATIONS[0].latex);
      setCasResult(null);
    }
  }, [resetSignal]);

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EQUATION_LIBRARY.filter((entry) => {
      const catMatch =
        selectedCategory === 'All' || entry.category === selectedCategory;
      const qMatch =
        !q ||
        entry.title.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.latex.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [searchQuery, selectedCategory]);

  const triggerSingleChalkWrite = useCallback(
    (id: string, color: ChalkColorId) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const el = eqDomRefs.current[id];
          if (!el) return;
          setIsWritingAnim(true);
          setIsAnimPaused(false);
          activeTimelineRef.current?.pause();
          activeTimelineRef.current = animateEquationChalkWrite(
            el,
            dustLayerRef.current,
            color,
            writingSpeed,
            () => {
              setIsWritingAnim(false);
              setIsAnimPaused(false);
            }
          );
        });
      });
    },
    [writingSpeed]
  );

  const handleWriteAllLineByLine = () => {
    const ordered = equations
      .map((eq) => ({
        el: eqDomRefs.current[eq.id],
        color: eq.color,
      }))
      .filter((item): item is { el: HTMLDivElement; color: ChalkColorId } => Boolean(item.el));

    if (ordered.length === 0) return;
    activeTimelineRef.current?.pause();
    setIsWritingAnim(true);
    setIsAnimPaused(false);
    activeTimelineRef.current = animateBoardLineByLine(
      ordered,
      dustLayerRef.current,
      writingSpeed,
      () => {
        setIsWritingAnim(false);
        setIsAnimPaused(false);
      }
    );
  };

  const handleTogglePauseAnim = () => {
    const tl = activeTimelineRef.current;
    if (!tl) return;
    if (isAnimPaused) {
      tl.play();
      setIsAnimPaused(false);
    } else {
      tl.pause();
      setIsAnimPaused(true);
    }
  };

  const addEquationToBoard = (
    latex: string,
    note?: string,
    color: ChalkColorId = activeChalkColor,
    highlighted = false
  ) => {
    if (!latex.trim()) return;
    const id = `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const maxY = equations.reduce((m, eq) => Math.max(m, eq.y), 0);
    const nextY = equations.length === 0 ? 78 : Math.min(540, maxY + 94);
    const newItem: ChalkEquationItem = {
      id,
      latex,
      note,
      color,
      highlighted,
      x: 56,
      y: nextY,
      scale: 1.05,
    };
    pushHistory([...equations, newItem], strokes);
    setSelectedId(id);
    setEditorLatex(latex);
    triggerSingleChalkWrite(id, color);
  };

  const handleEditorChange = (nextLatex: string) => {
    setEditorLatex(nextLatex);
    if (!selectedId) return;
    setEquations((prev) =>
      prev.map((eq) => (eq.id === selectedId ? { ...eq, latex: nextLatex } : eq))
    );
  };

  const handleDeleteWithErase = (id: string) => {
    const el = eqDomRefs.current[id];
    const removeNow = () => {
      const remaining = equations.filter((e) => e.id !== id);
      pushHistory(remaining, strokes);
      if (selectedId === id) {
        const nextSel = remaining[0];
        setSelectedId(nextSel?.id ?? '');
        setEditorLatex(nextSel?.latex ?? '');
      }
    };
    if (el) {
      animateChalkErase(el, dustLayerRef.current, removeNow);
    } else {
      removeNow();
    }
  };

  const handleColorSelected = (color: ChalkColorId) => {
    setActiveChalkColor(color);
    if (!selectedId) return;
    pushHistory(
      equations.map((eq) => (eq.id === selectedId ? { ...eq, color } : eq)),
      strokes
    );
  };

  const handleToggleHighlightSelected = (id: string) => {
    pushHistory(
      equations.map((eq) =>
        eq.id === id ? { ...eq, highlighted: !eq.highlighted } : eq
      ),
      strokes
    );
  };

  const handleRunCas = (op: CasOperation) => {
    const result = runCasOperation(op, editorLatex, {
      variable: casVar,
      evalPoint,
      limitPoint: '0',
    });
    setCasResult(result);
  };

  const handleWriteDerivationToBoard = () => {
    if (!casResult || !casResult.ok || casResult.steps.length === 0) return;

    const baseY =
      equations.length === 0
        ? 74
        : Math.min(360, equations.reduce((m, e) => Math.max(m, e.y), 0) + 92);

    const newItems: ChalkEquationItem[] = casResult.steps.map((step, i) => ({
      id: `deriv-${Date.now()}-${i}`,
      latex: step.latex,
      note: step.title,
      color: i === casResult.steps.length - 1 ? 'yellow' : i === 0 ? 'white' : 'blue',
      highlighted: i === casResult.steps.length - 1,
      x: 56,
      y: baseY + i * 86,
      scale: 0.96,
    }));

    const nextEqs = [...equations, ...newItems];
    pushHistory(nextEqs, strokes);
    setDrawerOpen(false);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const animTargets = newItems
          .map((item) => ({
            el: eqDomRefs.current[item.id],
            color: item.color,
          }))
          .filter((x): x is { el: HTMLDivElement; color: ChalkColorId } => Boolean(x.el));

        if (animTargets.length > 0) {
          activeTimelineRef.current?.pause();
          setIsWritingAnim(true);
          setIsAnimPaused(false);
          activeTimelineRef.current = animateBoardLineByLine(
            animTargets,
            dustLayerRef.current,
            writingSpeed,
            () => {
              setIsWritingAnim(false);
              setIsAnimPaused(false);
            }
          );
        }
      });
    });
  };

  const getBoardCoords = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tool === 'pen') {
      const pt = getBoardCoords(e.clientX, e.clientY);
      const stroke: FreehandStroke = {
        id: `str-${Date.now()}`,
        color: activeChalkColor,
        points: [pt],
      };
      drawingStrokeRef.current = stroke;
      setLiveStroke(stroke);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (tool === 'eraser') {
      const pt = getBoardCoords(e.clientX, e.clientY);
      eraseStrokesNear(pt.x, pt.y);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      setSelectedId('');
    }
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      const { id, startClientX, startClientY, origX, origY } = dragStateRef.current;
      const dx = e.clientX - startClientX;
      const dy = e.clientY - startClientY;
      setEquations((prev) =>
        prev.map((eq) =>
          eq.id === id
            ? {
                ...eq,
                x: Math.max(16, Math.min(1100, origX + dx)),
                y: Math.max(54, Math.min(680, origY + dy)),
              }
            : eq
        )
      );
      return;
    }

    if (tool === 'pen' && drawingStrokeRef.current) {
      const pt = getBoardCoords(e.clientX, e.clientY);
      const updated: FreehandStroke = {
        ...drawingStrokeRef.current,
        points: [...drawingStrokeRef.current.points, pt],
      };
      drawingStrokeRef.current = updated;
      setLiveStroke(updated);
      if (updated.points.length % 6 === 0) {
        spawnChalkDust(
          dustLayerRef.current,
          pt.x,
          pt.y,
          CHALK_COLORS[activeChalkColor].dustHex,
          2
        );
      }
    } else if (tool === 'eraser' && e.buttons === 1) {
      const pt = getBoardCoords(e.clientX, e.clientY);
      eraseStrokesNear(pt.x, pt.y);
    }
  };

  const handleBoardPointerUp = () => {
    if (dragStateRef.current) {
      dragStateRef.current = null;
      return;
    }
    if (tool === 'pen' && drawingStrokeRef.current) {
      const finished = drawingStrokeRef.current;
      drawingStrokeRef.current = null;
      setLiveStroke(null);
      if (finished.points.length >= 2) {
        pushHistory(equations, [...strokes, finished]);
      }
    }
  };

  const eraseStrokesNear = (x: number, y: number) => {
    const hitRadiusSq = 24 * 24;
    const kept = strokes.filter(
      (s) =>
        !s.points.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < hitRadiusSq)
    );
    if (kept.length !== strokes.length) {
      spawnChalkDust(dustLayerRef.current, x, y, 'rgba(241, 245, 249, 0.5)', 3);
      pushHistory(equations, kept);
    }
  };

  const handleClearBoard = () => {
    if (equations.length === 0 && strokes.length === 0) return;
    pushHistory([], []);
    setSelectedId('');
    setEditorLatex('');
  };

  const handleExportLatex = () => {
    const texLines = equations
      .map((eq, i) => `% Line ${i + 1}${eq.note ? `: ${eq.note}` : ''}\n\\[\n  ${eq.latex}\n\\]`)
      .join('\n\n');
    const doc = `\\documentclass{article}\n\\usepackage{amsmath, amssymb}\n\\title{Mathematical Research Chalkboard — Prof. Kato Geoffrey}\n\\begin{document}\n\\maketitle\n\n${texLines}\n\n\\end{document}\n`;
    const blob = new Blob([doc], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chalkboard_derivation.tex';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleInsertLibraryEntry = (entry: LibraryEquation) => {
    addEquationToBoard(entry.editableExample, entry.title);
    setDrawerOpen(false);
  };

  return (
    <div className="w-full relative flex flex-col min-h-[calc(100vh-49px)]">
      {/* Slim Single-Line Instrument Strip */}
      <div className="w-full bg-[#0E1117] border-b border-white/[0.08] px-5 sm:px-8 h-11 flex items-center justify-between gap-4 overflow-x-auto">
        {/* Left: Core Chalkboard Tools */}
        <div className="flex items-center gap-5 shrink-0">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setTool('select')}
              className={`inline-flex items-center gap-1.5 text-xs pb-0.5 border-b transition-colors ${
                tool === 'select'
                  ? 'border-sky-400 text-slate-100 font-medium'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MousePointer className="w-3.5 h-3.5" />
              <span>Select</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('pen')}
              className={`inline-flex items-center gap-1.5 text-xs pb-0.5 border-b transition-colors ${
                tool === 'pen'
                  ? 'border-sky-400 text-slate-100 font-medium'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Chalk</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('eraser')}
              className={`inline-flex items-center gap-1.5 text-xs pb-0.5 border-b transition-colors ${
                tool === 'eraser'
                  ? 'border-amber-400 text-amber-300 font-medium'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Eraser</span>
            </button>
          </div>

          <span className="h-3.5 w-px bg-white/10" aria-hidden="true" />

          {/* Chalk Color Dots */}
          <div className="flex items-center gap-2">
            {(Object.keys(CHALK_COLORS) as ChalkColorId[]).map((cid) => (
              <button
                key={cid}
                type="button"
                onClick={() => handleColorSelected(cid)}
                title={CHALK_COLORS[cid].label}
                className={`w-3.5 h-3.5 rounded-full transition-transform ${
                  activeChalkColor === cid
                    ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-[#0E1117] scale-110'
                    : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: CHALK_COLORS[cid].hex }}
              />
            ))}
          </div>

          <span className="h-3.5 w-px bg-white/10 hidden sm:inline-block" aria-hidden="true" />

          <div className="hidden sm:flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setBoardSurface((s) => (s === 'green' ? 'black' : 'green'))}
              className="text-slate-400 hover:text-slate-100 transition-colors"
            >
              {boardSurface === 'green' ? 'Green Slate' : 'Black Slate'}
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo"
              className="text-slate-400 disabled:opacity-30 hover:text-slate-100 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClearBoard}
              className="text-slate-400 hover:text-rose-300 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Right: On-Demand Drawers & Export */}
        <div className="flex items-center gap-5 text-xs shrink-0">
          <button
            type="button"
            onClick={() => openDrawer('compose')}
            className={`inline-flex items-center gap-1 font-medium transition-colors ${
              drawerOpen && drawerTab === 'compose'
                ? 'text-sky-400'
                : 'text-slate-100 hover:text-sky-400'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Write Equation</span>
          </button>

          <button
            type="button"
            onClick={() => openDrawer('library')}
            className={`transition-colors ${
              drawerOpen && drawerTab === 'library'
                ? 'text-sky-400 font-medium'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Library
          </button>

          <button
            type="button"
            onClick={() => openDrawer('solve')}
            className={`transition-colors ${
              drawerOpen && drawerTab === 'solve'
                ? 'text-sky-400 font-medium'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Solve &amp; Derive
          </button>

          <span className="h-3.5 w-px bg-white/10 hidden md:inline-block" aria-hidden="true" />

          <button
            type="button"
            onClick={handleExportLatex}
            className="hidden md:inline-flex items-center gap-1 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.tex</span>
          </button>
        </div>
      </div>

      {/* FULL-WIDTH CHALKBOARD SURFACE */}
      <div className="relative flex-1 flex flex-col">
        <div
          ref={boardRef}
          onPointerDown={handleBoardPointerDown}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={handleBoardPointerUp}
          onPointerCancel={handleBoardPointerUp}
          className={`relative flex-1 w-full min-h-[580px] select-none overflow-hidden ${
            boardSurface === 'green' ? 'chalkboard-green' : 'chalkboard-black'
          } ${
            tool === 'pen'
              ? 'cursor-crosshair'
              : tool === 'eraser'
              ? 'cursor-cell'
              : 'cursor-default'
          }`}
        >
          {/* Subtle Chalkboard Attribution */}
          <div className="pointer-events-none absolute top-4 left-6 right-6 flex items-center justify-between text-[11px] font-mono text-slate-200/35">
            <span>MATHEMATICS &amp; QUANTUM PHYSICS</span>
            <span>Prof. Kato Geoffrey</span>
          </div>

          {/* Freehand Chalk Strokes SVG Layer */}
          <svg className="pointer-events-none absolute inset-0 w-full h-full z-10">
            {strokes.map((stroke) => (
              <polyline
                key={stroke.id}
                fill="none"
                stroke={CHALK_COLORS[stroke.color].hex}
                strokeOpacity="0.88"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={stroke.points
                  .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                  .join(' ')}
              />
            ))}
            {liveStroke && (
              <polyline
                fill="none"
                stroke={CHALK_COLORS[liveStroke.color].hex}
                strokeOpacity="0.92"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={liveStroke.points
                  .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                  .join(' ')}
              />
            )}
          </svg>

          {/* Chalk Dust Particle Overlay */}
          <div
            ref={dustLayerRef}
            className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
          />

          {equations.length === 0 && strokes.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
              <p className="text-base text-slate-200/60">
                Chalkboard is clear.
              </p>
              <p className="text-xs text-slate-300/40 mt-1">
                Click Write Equation above, choose from the Library, or sketch directly with Chalk.
              </p>
            </div>
          )}

          {/* Movable, Editable Chalk Equations */}
          {equations.map((eq) => {
            const isSelected = eq.id === selectedId;
            const glowClass = `chalk-glow-${eq.color}`;
            return (
              <div
                key={eq.id}
                ref={(node) => {
                  eqDomRefs.current[eq.id] = node;
                }}
                style={{
                  left: `${eq.x}px`,
                  top: `${eq.y}px`,
                  transform: `scale(${eq.scale})`,
                  transformOrigin: 'top left',
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (tool === 'eraser') {
                    handleDeleteWithErase(eq.id);
                    return;
                  }
                  selectEquation(eq);
                  if (tool === 'select') {
                    dragStateRef.current = {
                      id: eq.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: eq.x,
                      origY: eq.y,
                    };
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  selectEquation(eq);
                  openDrawer('compose');
                }}
                className={`group absolute z-20 max-w-[calc(100%-80px)] px-3.5 py-2 transition-colors ${
                  tool === 'select' ? 'cursor-move' : 'cursor-pointer'
                } ${
                  isSelected
                    ? 'bg-white/[0.04] outline outline-1 outline-sky-400/45'
                    : eq.highlighted
                    ? 'bg-yellow-300/[0.04]'
                    : 'hover:bg-white/[0.02]'
                }`}
              >
                {/* Contextual Micro-Actions ONLY when selected */}
                {isSelected && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute -top-7 left-0 flex items-center gap-3 bg-[#0E1117] border border-white/15 px-2.5 py-1 text-[11px] text-slate-300"
                  >
                    <button
                      type="button"
                      onClick={() => openDrawer('compose')}
                      className="hover:text-sky-400 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openDrawer('solve')}
                      className="hover:text-emerald-400 transition-colors"
                    >
                      Solve
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerSingleChalkWrite(eq.id, eq.color)}
                      title="Replay chalk stroke"
                      className="hover:text-sky-400 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleHighlightSelected(eq.id)}
                      title="Toggle highlight"
                      className="hover:text-yellow-300 transition-colors"
                    >
                      <Highlighter className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteWithErase(eq.id)}
                      title="Erase equation"
                      className="hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {eq.note && (
                  <div className="text-[10px] font-mono text-slate-200/50 mb-0.5">
                    {eq.note}
                  </div>
                )}
                <div className={`text-base sm:text-lg ${glowClass}`}>
                  <MathTex tex={eq.latex} display />
                </div>
              </div>
            );
          })}
        </div>

        {/* Minimal Anodized Slate Chalk Rail */}
        <div className="bg-[#101319] border-t border-white/[0.08] px-5 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleWriteAllLineByLine}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-white text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Animate Board</span>
            </button>

            {isWritingAnim && (
              <button
                type="button"
                onClick={handleTogglePauseAnim}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-white/15 text-slate-100"
              >
                {isAnimPaused ? (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            )}

            <label className="flex items-center gap-2.5 text-xs text-slate-400">
              <span className="whitespace-nowrap">Speed</span>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.2}
                value={writingSpeed}
                onChange={(e) => setWritingSpeed(parseFloat(e.target.value))}
                className="w-20 lab-slider"
              />
              <span className="font-mono tabular-nums text-[11px] text-slate-200">
                {writingSpeed.toFixed(1)}×
              </span>
            </label>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="hidden md:inline">
              Drag equations to arrange · Double-click to edit
            </span>
            <div className="hidden sm:flex items-center gap-2" aria-hidden="true">
              <span className="w-7 h-1.5 bg-[#f1f5f9]/85" />
              <span className="w-6 h-1.5 bg-[#7dd3fc]/85" />
              <span className="w-7 h-1.5 bg-[#fde047]/85" />
              <span className="w-6 h-1.5 bg-[#86efac]/85" />
            </div>
          </div>
        </div>

        {/* ON-DEMAND SLIDE-OVER DRAWER (CLOSED BY DEFAULT) */}
        {drawerOpen && (
          <aside
            aria-label="Chalkboard Tools Drawer"
            className="absolute top-0 right-0 bottom-0 z-40 w-full sm:w-[400px] bg-[#0E1117]/98 border-l border-white/[0.1] flex flex-col shadow-2xl"
          >
            {/* Drawer Header & Tabs */}
            <div className="px-5 h-11 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-5 text-xs">
                {(
                  [
                    ['compose', 'Compose'],
                    ['library', 'Library'],
                    ['solve', 'Solve'],
                  ] as Array<[DrawerTab, string]>
                ).map(([tabId, label]) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setDrawerTab(tabId)}
                    className={`relative py-3 transition-colors ${
                      drawerTab === tabId
                        ? 'text-slate-100 font-medium'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                    {drawerTab === tabId && (
                      <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-sky-400" />
                    )}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="text-slate-400 hover:text-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto">
              {/* TAB 1: COMPOSE / EDIT */}
              {drawerTab === 'compose' && (
                <div className="divide-y divide-white/[0.08]">
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium">
                        {selectedId ? 'Editing Selected Equation' : 'New Equation'}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setEditorMode('visual')}
                          className={`pb-0.5 border-b ${
                            editorMode === 'visual'
                              ? 'border-sky-400 text-slate-100'
                              : 'border-transparent text-slate-500'
                          }`}
                        >
                          MathLive
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditorMode('latex')}
                          className={`pb-0.5 border-b ${
                            editorMode === 'latex'
                              ? 'border-sky-400 text-slate-100'
                              : 'border-transparent text-slate-500'
                          }`}
                        >
                          LaTeX
                        </button>
                      </div>
                    </div>

                    {editorMode === 'visual' ? (
                      <MathLiveInput
                        ref={mathLiveRef}
                        value={editorLatex}
                        onChange={handleEditorChange}
                        placeholder="Type mathematical expression..."
                      />
                    ) : (
                      <textarea
                        rows={3}
                        value={editorLatex}
                        onChange={(e) => handleEditorChange(e.target.value)}
                        className="w-full p-2.5 bg-[#080A0E] border border-white/10 font-mono text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                        placeholder="Enter LaTeX..."
                      />
                    )}

                    <div className="grid grid-cols-6 gap-1 pt-1">
                      {ESSENTIAL_SYMBOLS.map((sym) => (
                        <button
                          key={sym.title}
                          type="button"
                          title={sym.title}
                          onClick={() => {
                            if (editorMode === 'visual' && mathLiveRef.current) {
                              mathLiveRef.current.insertLatex(sym.latex);
                            } else {
                              handleEditorChange(`${editorLatex} ${sym.latex}`.trim());
                            }
                          }}
                          className="py-1.5 text-[11px] font-mono bg-[#080A0E] hover:bg-white/[0.06] border border-white/[0.08] text-slate-200 transition-colors"
                        >
                          {sym.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          addEquationToBoard(editorLatex);
                          setDrawerOpen(false);
                        }}
                        className="flex-1 py-2 text-xs font-medium bg-slate-100 hover:bg-white text-slate-950 transition-colors"
                      >
                        Write New Line to Board
                      </button>
                      {selectedId && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerSingleChalkWrite(
                              selectedId,
                              equations.find((e) => e.id === selectedId)?.color ?? 'white'
                            );
                            setDrawerOpen(false);
                          }}
                          className="px-3 py-2 text-xs border border-white/15 text-slate-200 hover:border-white/30 transition-colors"
                        >
                          Replay
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Contextual Visual Sync */}
                  <div className="p-5 space-y-2">
                    <div className="text-xs font-medium text-slate-300">
                      Lab Coupling
                    </div>
                    <ChalkboardContextVisuals
                      latex={editorLatex}
                      onUpdateLatex={handleEditorChange}
                      onLaunchLab={onLaunchLab}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: LIBRARY */}
              {drawerTab === 'library' && (
                <div>
                  <div className="p-5 border-b border-white/[0.08] space-y-3">
                    <div className="relative border-b border-white/[0.12] focus-within:border-sky-400">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-0 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search calculus, Euler, ODE..."
                        className="w-full pl-6 pr-2 py-1.5 text-xs bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>

                    <select
                      value={selectedCategory}
                      onChange={(e) =>
                        setSelectedCategory(e.target.value as LibraryCategory | 'All')
                      }
                      aria-label="Filter category"
                      className="w-full py-1.5 text-xs bg-[#080A0E] border border-white/10 px-2 text-slate-200 focus:outline-none"
                    >
                      <option value="All">All Categories (7)</option>
                      {LIBRARY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="divide-y divide-white/[0.06]">
                    {filteredLibrary.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleInsertLibraryEntry(entry)}
                        className="w-full text-left px-5 py-4 hover:bg-white/[0.03] space-y-1.5 transition-colors block"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-sky-400 font-medium">{entry.category}</span>
                          <span className="text-emerald-400">+ Write</span>
                        </div>
                        <div className="text-xs font-medium text-slate-100">
                          {entry.title}
                        </div>
                        <div className="py-1 text-xs text-slate-200 overflow-x-auto">
                          <MathTex tex={entry.latex} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: SOLVE & DERIVE (CAS) */}
              {drawerTab === 'solve' && (
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-medium">
                      Symbolic Solver
                    </span>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <label className="flex items-center gap-1">
                        <span>Var</span>
                        <input
                          type="text"
                          value={casVar}
                          onChange={(e) => setCasVar(e.target.value.trim() || 'x')}
                          className="w-7 bg-[#080A0E] border-b border-white/15 font-mono text-slate-100 text-center focus:outline-none"
                        />
                      </label>
                      <label className="flex items-center gap-1">
                        <span>At</span>
                        <input
                          type="number"
                          value={evalPoint}
                          onChange={(e) => setEvalPoint(parseFloat(e.target.value) || 0)}
                          className="w-10 bg-[#080A0E] border-b border-white/15 font-mono text-slate-100 text-center focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="py-2 px-3 bg-[#080A0E] border-y border-white/[0.08] text-xs text-slate-200 overflow-x-auto">
                    <MathTex tex={editorLatex || '0'} />
                  </div>

                  <div className="grid grid-cols-3 gap-px bg-white/[0.08] border border-white/[0.08]">
                    {(
                      [
                        ['differentiate', 'Differentiate'],
                        ['integrate', 'Integrate'],
                        ['simplify', 'Simplify'],
                        ['factor', 'Factor'],
                        ['expand', 'Expand'],
                        ['solve', 'Solve'],
                        ['evaluate', 'Evaluate'],
                        ['limit', 'Limit'],
                        ['matrix', 'Matrix'],
                      ] as Array<[CasOperation, string]>
                    ).map(([op, label]) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => handleRunCas(op)}
                        className="py-2 text-[11px] font-medium bg-[#080A0E] hover:bg-white/[0.05] text-slate-200 hover:text-sky-300 transition-colors"
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {casResult && (
                    <div className="pt-2 space-y-3 border-t border-white/[0.08]">
                      {casResult.ok ? (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-emerald-400 capitalize">
                              {casResult.operation}
                            </span>
                            <button
                              type="button"
                              onClick={handleWriteDerivationToBoard}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Write Derivation to Board</span>
                            </button>
                          </div>

                          <div className="py-2.5 px-3 bg-[#080A0E] border-y border-white/[0.08] text-sky-200 overflow-x-auto">
                            <MathTex tex={casResult.symbolicLatex} display />
                          </div>

                          {casResult.numericApprox && (
                            <div className="text-[11px] font-mono tabular-nums text-slate-300 flex items-center justify-between py-1 border-b border-white/[0.06]">
                              <span className="text-slate-500">Numeric</span>
                              <span className="text-amber-300">{casResult.numericApprox}</span>
                            </div>
                          )}

                          <div className="divide-y divide-white/[0.06]">
                            {casResult.steps.map((s, idx) => (
                              <div key={idx} className="py-2.5 space-y-1">
                                <div className="text-[11px] font-medium text-slate-200">
                                  {s.title}
                                </div>
                                <div className="text-xs text-slate-100 overflow-x-auto">
                                  <MathTex tex={s.latex} />
                                </div>
                                <p className="text-[10.5px] text-slate-500 leading-snug">
                                  {s.explanation}
                                </p>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-amber-300 leading-relaxed">
                          {casResult.limitationNote || casResult.error}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
