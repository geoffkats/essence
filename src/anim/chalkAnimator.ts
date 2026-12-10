import { animate, createTimeline, type Timeline } from 'animejs';

export type ChalkColorId = 'white' | 'blue' | 'yellow' | 'green';

export const CHALK_COLORS: Record<
  ChalkColorId,
  { label: string; hex: string; dustHex: string }
> = {
  white: { label: 'White Chalk', hex: '#f1f5f9', dustHex: 'rgba(241, 245, 249, 0.7)' },
  blue: { label: 'Blue Chalk', hex: '#7dd3fc', dustHex: 'rgba(125, 211, 252, 0.72)' },
  yellow: { label: 'Yellow Chalk', hex: '#fde047', dustHex: 'rgba(253, 224, 71, 0.72)' },
  green: { label: 'Green Chalk', hex: '#86efac', dustHex: 'rgba(134, 239, 172, 0.72)' },
};

/**
 * Spawns 3-5 subtle chalk dust particles at (x, y) relative to the dustLayer element,
 * animated exclusively with Anime.js.
 */
export function spawnChalkDust(
  dustLayer: HTMLElement | null,
  x: number,
  y: number,
  colorHex: string,
  count = 4
): void {
  if (!dustLayer) return;

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    const size = 2 + Math.random() * 2.5;
    dot.style.position = 'absolute';
    dot.style.left = `${x + (Math.random() - 0.5) * 14}px`;
    dot.style.top = `${y + (Math.random() - 0.5) * 12}px`;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.borderRadius = '9999px';
    dot.style.backgroundColor = colorHex;
    dot.style.pointerEvents = 'none';
    dot.style.opacity = '0.75';
    dustLayer.appendChild(dot);

    animate(dot, {
      translateX: (Math.random() - 0.5) * 26,
      translateY: 10 + Math.random() * 24,
      scale: [1, 0.2],
      opacity: [0.75, 0],
      duration: 520 + Math.random() * 340,
      ease: 'outCubic',
      onComplete: () => {
        dot.remove();
      },
    });
  }
}

interface GlyphTarget {
  el: SVGGeometryElement;
  left: number;
  top: number;
  length: number;
}

function collectOrderedGlyphs(container: HTMLElement): GlyphTarget[] {
  const raw = Array.from(
    container.querySelectorAll('svg path, svg rect, svg line')
  ) as SVGGeometryElement[];

  const targets: GlyphTarget[] = [];
  for (const el of raw) {
    // Skip invisible clipping/placeholder elements if any
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    let length = 1200;
    try {
      length = Math.max(40, el.getTotalLength());
    } catch {
      length = 800;
    }
    targets.push({
      el,
      left: rect.left,
      top: rect.top,
      length,
    });
  }

  // Sort roughly top-to-bottom (row bands) then left-to-right for natural handwriting order
  targets.sort((a, b) => {
    if (Math.abs(a.top - b.top) > 18) return a.top - b.top;
    return a.left - b.left;
  });
  return targets;
}

/**
 * Animates a single MathJax SVG equation block as progressive left-to-right chalk strokes.
 */
export function animateEquationChalkWrite(
  equationEl: HTMLElement,
  dustLayer: HTMLElement | null,
  chalkColor: ChalkColorId,
  speed = 1,
  onComplete?: () => void
): Timeline | null {
  const glyphs = collectOrderedGlyphs(equationEl);
  if (glyphs.length === 0) {
    onComplete?.();
    return null;
  }

  const palette = CHALK_COLORS[chalkColor];
  const boardRect = dustLayer?.getBoundingClientRect();
  const safeSpeed = Math.max(0.3, Math.min(3, speed));
  const perGlyphMs = Math.max(26, Math.round(72 / safeSpeed));
  const staggerMs = Math.max(12, Math.round(28 / safeSpeed));

  // Prepare initial un-drawn state
  for (const g of glyphs) {
    g.el.style.stroke = palette.hex;
    g.el.style.strokeWidth = '34';
    g.el.style.strokeLinecap = 'round';
    g.el.style.strokeLinejoin = 'round';
    g.el.style.strokeDasharray = `${g.length}`;
    g.el.style.strokeDashoffset = `${g.length}`;
    g.el.style.fillOpacity = '0';
  }

  const tl = createTimeline({
    autoplay: true,
    onComplete: () => {
      for (const g of glyphs) {
        g.el.style.strokeDasharray = '';
        g.el.style.strokeDashoffset = '';
        g.el.style.strokeWidth = '';
        g.el.style.fillOpacity = '1';
      }
      onComplete?.();
    },
  });

  glyphs.forEach((g, idx) => {
    const startAt = idx * staggerMs;
    const proxy = { offset: g.length, fill: 0 };
    let dustEmitted = false;

    tl.add(
      proxy,
      {
        offset: 0,
        fill: 1,
        duration: perGlyphMs,
        ease: 'outQuad',
        onUpdate: () => {
          g.el.style.strokeDashoffset = `${proxy.offset}`;
          g.el.style.fillOpacity = `${Math.max(0, (proxy.fill - 0.35) / 0.65)}`;
          if (!dustEmitted && proxy.fill > 0.25 && boardRect) {
            dustEmitted = true;
            if (idx % 2 === 0) {
              const r = g.el.getBoundingClientRect();
              spawnChalkDust(
                dustLayer,
                r.left - boardRect.left + r.width * 0.5,
                r.top - boardRect.top + r.height * 0.5,
                palette.dustHex,
                2
              );
            }
          }
        },
      },
      startAt
    );
  });

  return tl;
}

/**
 * Animates a sequence of equation elements line-by-line, returning a master Anime.js timeline
 * supporting pause(), play(), and restart().
 */
export function animateBoardLineByLine(
  elements: Array<{ el: HTMLElement; color: ChalkColorId }>,
  dustLayer: HTMLElement | null,
  speed = 1,
  onComplete?: () => void
): Timeline {
  const safeSpeed = Math.max(0.3, Math.min(3, speed));
  const boardRect = dustLayer?.getBoundingClientRect();
  const staggerMs = Math.max(10, Math.round(24 / safeSpeed));
  const perGlyphMs = Math.max(24, Math.round(64 / safeSpeed));

  const master = createTimeline({
    autoplay: true,
    onComplete: () => {
      onComplete?.();
    },
  });

  let cursorTime = 0;

  for (const item of elements) {
    const glyphs = collectOrderedGlyphs(item.el);
    const palette = CHALK_COLORS[item.color];

    for (const g of glyphs) {
      g.el.style.stroke = palette.hex;
      g.el.style.strokeWidth = '34';
      g.el.style.strokeLinecap = 'round';
      g.el.style.strokeLinejoin = 'round';
      g.el.style.strokeDasharray = `${g.length}`;
      g.el.style.strokeDashoffset = `${g.length}`;
      g.el.style.fillOpacity = '0';
    }

    glyphs.forEach((g, idx) => {
      const startAt = cursorTime + idx * staggerMs;
      const proxy = { offset: g.length, fill: 0 };
      let dustEmitted = false;

      master.add(
        proxy,
        {
          offset: 0,
          fill: 1,
          duration: perGlyphMs,
          ease: 'outQuad',
          onUpdate: () => {
            g.el.style.strokeDashoffset = `${proxy.offset}`;
            g.el.style.fillOpacity = `${Math.max(0, (proxy.fill - 0.35) / 0.65)}`;
            if (!dustEmitted && proxy.fill > 0.25 && boardRect && idx % 3 === 0) {
              dustEmitted = true;
              const r = g.el.getBoundingClientRect();
              spawnChalkDust(
                dustLayer,
                r.left - boardRect.left + r.width * 0.5,
                r.top - boardRect.top + r.height * 0.5,
                palette.dustHex,
                2
              );
            }
          },
          onComplete: () => {
            g.el.style.strokeDasharray = '';
            g.el.style.strokeDashoffset = '';
            g.el.style.strokeWidth = '';
            g.el.style.fillOpacity = '1';
          },
        },
        startAt
      );
    });

    cursorTime += glyphs.length * staggerMs + Math.round(140 / safeSpeed);
  }

  return master;
}

/**
 * Animates erasing an equation block horizontally with chalk dust sweep before removal.
 */
export function animateChalkErase(
  equationEl: HTMLElement,
  dustLayer: HTMLElement | null,
  onComplete: () => void
): void {
  const boardRect = dustLayer?.getBoundingClientRect();
  const eqRect = equationEl.getBoundingClientRect();
  if (boardRect) {
    for (let s = 0; s < 3; s++) {
      spawnChalkDust(
        dustLayer,
        eqRect.left - boardRect.left + (eqRect.width * (s + 0.5)) / 3,
        eqRect.top - boardRect.top + eqRect.height * 0.5,
        'rgba(226, 232, 240, 0.55)',
        5
      );
    }
  }

  animate(equationEl, {
    opacity: [1, 0],
    translateX: [0, 14],
    filter: ['blur(0px)', 'blur(4px)'],
    duration: 320,
    ease: 'inQuad',
    onComplete,
  });
}
