import { animate, svg as animeSvg, type JSAnimation } from 'animejs';

export function stopAnimation(anim: JSAnimation | null | undefined): void {
  if (anim) {
    anim.pause();
  }
}

/**
 * Smoothly animates a scalar numeric state (e.g. angle theta) using Anime.js,
 * invoking onUpdate on every frame so mathematical calculations stay 100% synchronized.
 */
export function animateScalar(
  from: number,
  to: number,
  duration: number,
  onUpdate: (value: number) => void,
  onComplete?: () => void
): JSAnimation {
  const proxy = { value: from };
  return animate(proxy, {
    value: to,
    duration,
    ease: 'outCubic',
    onUpdate: () => {
      onUpdate(proxy.value);
    },
    onComplete: () => {
      onUpdate(to);
      onComplete?.();
    },
  });
}

/**
 * Smoothly animates two numeric parameters simultaneously (e.g. triangle angle & hypotenuse).
 */
export function animatePair(
  fromA: number,
  toA: number,
  fromB: number,
  toB: number,
  duration: number,
  onUpdate: (a: number, b: number) => void,
  onComplete?: () => void
): JSAnimation {
  const proxy = { a: fromA, b: fromB };
  return animate(proxy, {
    a: toA,
    b: toB,
    duration,
    ease: 'outCubic',
    onUpdate: () => {
      onUpdate(proxy.a, proxy.b);
    },
    onComplete: () => {
      onUpdate(toA, toB);
      onComplete?.();
    },
  });
}

/**
 * Smoothly animates four wave parameters simultaneously for preset transitions.
 */
export function animateWavePreset(
  from: { amplitude: number; frequency: number; phaseRad: number; verticalShift: number },
  to: { amplitude: number; frequency: number; phaseRad: number; verticalShift: number },
  duration: number,
  onUpdate: (params: {
    amplitude: number;
    frequency: number;
    phaseRad: number;
    verticalShift: number;
  }) => void,
  onComplete?: () => void
): JSAnimation {
  const proxy = { ...from };
  return animate(proxy, {
    amplitude: to.amplitude,
    frequency: to.frequency,
    phaseRad: to.phaseRad,
    verticalShift: to.verticalShift,
    duration,
    ease: 'outQuart',
    onUpdate: () => {
      onUpdate({
        amplitude: proxy.amplitude,
        frequency: proxy.frequency,
        phaseRad: proxy.phaseRad,
        verticalShift: proxy.verticalShift,
      });
    },
    onComplete: () => {
      onUpdate({ ...to });
      onComplete?.();
    },
  });
}

/**
 * Animates an SVG path drawing from 0 to 100% using Anime.js createDrawable.
 */
export function animateSvgDraw(
  pathElement: SVGGeometryElement | null,
  duration = 550
): JSAnimation | null {
  if (!pathElement) return null;
  try {
    const [drawable] = animeSvg.createDrawable(pathElement);
    if (!drawable) return null;
    return animate(drawable, {
      draw: ['0 0', '0 1'],
      duration,
      ease: 'outCubic',
    });
  } catch {
    return null;
  }
}

/**
 * Subtle mathematical confirmation pulse on an SVG or HTML element.
 */
export function animateFeedbackPulse(element: Element | null): JSAnimation | null {
  if (!element) return null;
  return animate(element, {
    scale: [1, 1.06, 1],
    duration: 280,
    ease: 'outQuad',
  });
}
