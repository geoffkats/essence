export type QuadrantId =
  | 'I'
  | 'II'
  | 'III'
  | 'IV'
  | '+X'
  | '+Y'
  | '-X'
  | '-Y';

export interface TrigState {
  deg: number;
  normalizedDeg: number;
  rad: number;
  sin: number;
  cos: number;
  tan: number | null;
  isTanUndefined: boolean;
  csc: number | null;
  sec: number | null;
  cot: number | null;
  quadrant: QuadrantId;
  quadrantLabel: string;
  referenceAngleDeg: number;
  exactPiTex: string | null;
}

export interface RightTriangleState {
  angleDeg: number;
  complementDeg: number;
  angleRad: number;
  hypotenuse: number;
  opposite: number;
  adjacent: number;
  sin: number;
  cos: number;
  tan: number;
  area: number;
  perimeter: number;
  pythagoreanSum: number;
  hypotenuseSquared: number;
}

export type WaveFunctionType = 'sin' | 'cos' | 'tan';

export interface WaveParameters {
  fn: WaveFunctionType;
  amplitude: number;
  frequency: number;
  phaseRad: number;
  verticalShift: number;
}

export interface IdentityCheck {
  id: string;
  title: string;
  formulaTex: string;
  substitutedTex: string;
  lhs: number | null;
  rhs: number | null;
  isUndefined: boolean;
  residual: number | null;
  verified: boolean;
  explanation: string;
}

const EPSILON_ZERO = 1e-10;
const EPSILON_ASYMPTOTE = 1e-6;

export function cleanZero(value: number): number {
  return Math.abs(value) < EPSILON_ZERO ? 0 : value;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function normalizeDeg(deg: number): number {
  const mod = ((deg % 360) + 360) % 360;
  return Math.abs(mod - 360) < 1e-9 ? 0 : mod;
}

export function formatNum(value: number | null, decimals = 4): string {
  if (value === null || !Number.isFinite(value)) return 'Undefined';
  const cleaned = cleanZero(value);
  return cleaned.toFixed(decimals);
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Returns an exact LaTeX representation in multiples of pi when deg is close to a multiple of 15 degrees.
 */
export function formatExactPiFractionTex(deg: number): string | null {
  const rounded = Math.round(deg);
  if (Math.abs(deg - rounded) > 0.05) return null;
  if (rounded === 0) return '0';

  if (rounded % 15 !== 0) return null;
  const divisor = gcd(rounded, 180);
  const num = rounded / divisor;
  const den = 180 / divisor;

  const sign = num < 0 ? '-' : '';
  const absNum = Math.abs(num);

  if (den === 1) {
    return absNum === 1 ? `${sign}\\pi` : `${sign}${absNum}\\pi`;
  }
  const numPart = absNum === 1 ? '\\pi' : `${absNum}\\pi`;
  return `${sign}\\frac{${numPart}}{${den}}`;
}

export function computeTrigState(deg: number): TrigState {
  const rad = degToRad(deg);
  const cosRaw = Math.cos(rad);
  const sinRaw = Math.sin(rad);

  const cos = cleanZero(cosRaw);
  const sin = cleanZero(sinRaw);
  const isTanUndefined = Math.abs(cosRaw) < EPSILON_ASYMPTOTE;
  const tan = isTanUndefined ? null : cleanZero(sinRaw / cosRaw);

  const isSinZero = Math.abs(sinRaw) < EPSILON_ASYMPTOTE;
  const csc = isSinZero ? null : cleanZero(1 / sinRaw);
  const sec = isTanUndefined ? null : cleanZero(1 / cosRaw);
  const cot = isSinZero ? null : cleanZero(cosRaw / sinRaw);

  const norm = normalizeDeg(deg);
  let quadrant: QuadrantId = 'I';
  let quadrantLabel = 'Quadrant I (+, +)';
  let referenceAngleDeg = norm;

  if (Math.abs(norm - 0) < 1e-4 || Math.abs(norm - 360) < 1e-4) {
    quadrant = '+X';
    quadrantLabel = 'Positive X-Axis (1, 0)';
    referenceAngleDeg = 0;
  } else if (Math.abs(norm - 90) < 1e-4) {
    quadrant = '+Y';
    quadrantLabel = 'Positive Y-Axis (0, 1)';
    referenceAngleDeg = 90;
  } else if (Math.abs(norm - 180) < 1e-4) {
    quadrant = '-X';
    quadrantLabel = 'Negative X-Axis (-1, 0)';
    referenceAngleDeg = 0;
  } else if (Math.abs(norm - 270) < 1e-4) {
    quadrant = '-Y';
    quadrantLabel = 'Negative Y-Axis (0, -1)';
    referenceAngleDeg = 90;
  } else if (norm > 0 && norm < 90) {
    quadrant = 'I';
    quadrantLabel = 'Quadrant I (cos +, sin +)';
    referenceAngleDeg = norm;
  } else if (norm > 90 && norm < 180) {
    quadrant = 'II';
    quadrantLabel = 'Quadrant II (cos −, sin +)';
    referenceAngleDeg = 180 - norm;
  } else if (norm > 180 && norm < 270) {
    quadrant = 'III';
    quadrantLabel = 'Quadrant III (cos −, sin −)';
    referenceAngleDeg = norm - 180;
  } else {
    quadrant = 'IV';
    quadrantLabel = 'Quadrant IV (cos +, sin −)';
    referenceAngleDeg = 360 - norm;
  }

  return {
    deg,
    normalizedDeg: norm,
    rad,
    sin,
    cos,
    tan,
    isTanUndefined,
    csc,
    sec,
    cot,
    quadrant,
    quadrantLabel,
    referenceAngleDeg,
    exactPiTex: formatExactPiFractionTex(deg),
  };
}

export function computeRightTriangle(
  angleDeg: number,
  hypotenuse: number
): RightTriangleState {
  const clampedAngle = Math.max(5, Math.min(85, angleDeg));
  const clampedHyp = Math.max(1, Math.min(20, hypotenuse));
  const angleRad = degToRad(clampedAngle);
  const sin = cleanZero(Math.sin(angleRad));
  const cos = cleanZero(Math.cos(angleRad));
  const tan = cleanZero(Math.tan(angleRad));
  const opposite = cleanZero(clampedHyp * sin);
  const adjacent = cleanZero(clampedHyp * cos);

  return {
    angleDeg: clampedAngle,
    complementDeg: cleanZero(90 - clampedAngle),
    angleRad,
    hypotenuse: clampedHyp,
    opposite,
    adjacent,
    sin,
    cos,
    tan,
    area: 0.5 * opposite * adjacent,
    perimeter: opposite + adjacent + clampedHyp,
    pythagoreanSum: opposite * opposite + adjacent * adjacent,
    hypotenuseSquared: clampedHyp * clampedHyp,
  };
}

/**
 * Evaluates y = A * fn(2 * pi * f * x + phi) + D
 * where x is in cycles (1 cycle = 2pi radians), f is frequency in cycles per unit x,
 * phi is phase shift in radians, and D is vertical displacement.
 */
export function evaluateWave(
  params: WaveParameters,
  xCycles: number
): number | null {
  const arg = 2 * Math.PI * params.frequency * xCycles + params.phaseRad;
  if (params.fn === 'sin') {
    return params.amplitude * Math.sin(arg) + params.verticalShift;
  }
  if (params.fn === 'cos') {
    return params.amplitude * Math.cos(arg) + params.verticalShift;
  }
  const cosArg = Math.cos(arg);
  if (Math.abs(cosArg) < 0.045) {
    return null;
  }
  const raw = params.amplitude * (Math.sin(arg) / cosArg) + params.verticalShift;
  if (!Number.isFinite(raw) || Math.abs(raw) > 12) {
    return null;
  }
  return raw;
}

/**
 * Generates clean disconnected SVG path segments so tangent asymptotes never draw vertical bridge lines.
 */
export function buildWaveSvgSegments(
  params: WaveParameters,
  xMin: number,
  xMax: number,
  samples: number,
  toSvgX: (x: number) => number,
  toSvgY: (y: number) => number,
  yClipMin = -6,
  yClipMax = 6
): string[] {
  const paths: string[] = [];
  let currentPoints: string[] = [];
  let prevY: number | null = null;

  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples;
    const y = evaluateWave(params, x);

    const outOfRange = y === null || y < yClipMin || y > yClipMax;
    const jumpedAsymptote =
      params.fn === 'tan' &&
      prevY !== null &&
      y !== null &&
      Math.abs(y - prevY) > 4.5 &&
      Math.sign(y) !== Math.sign(prevY);

    if (outOfRange || jumpedAsymptote) {
      if (currentPoints.length >= 2) {
        paths.push(`M ${currentPoints.join(' L ')}`);
      }
      currentPoints = [];
      prevY = null;
      if (!outOfRange && y !== null) {
        currentPoints.push(`${toSvgX(x).toFixed(2)},${toSvgY(y).toFixed(2)}`);
        prevY = y;
      }
    } else if (y !== null) {
      currentPoints.push(`${toSvgX(x).toFixed(2)},${toSvgY(y).toFixed(2)}`);
      prevY = y;
    }
  }

  if (currentPoints.length >= 2) {
    paths.push(`M ${currentPoints.join(' L ')}`);
  }

  return paths;
}

export function buildWaveEquationTex(params: WaveParameters): string {
  const fnName = `\\${params.fn}`;
  const ampStr =
    Math.abs(params.amplitude - 1) < 1e-3
      ? ''
      : Math.abs(params.amplitude + 1) < 1e-3
      ? '-'
      : `${params.amplitude.toFixed(2)}`;
  const freqStr = params.frequency.toFixed(2);
  const phaseDeg = Math.round(radToDeg(params.phaseRad));
  const phasePi = formatExactPiFractionTex(phaseDeg);
  const phaseTerm =
    Math.abs(params.phaseRad) < 1e-3
      ? ''
      : params.phaseRad > 0
      ? ` + ${phasePi ?? params.phaseRad.toFixed(2)}`
      : ` - ${(phasePi ? phasePi.replace('-', '') : Math.abs(params.phaseRad).toFixed(2))}`;

  const shiftTerm =
    Math.abs(params.verticalShift) < 1e-3
      ? ''
      : params.verticalShift > 0
      ? ` + ${params.verticalShift.toFixed(2)}`
      : ` - ${Math.abs(params.verticalShift).toFixed(2)}`;

  return `y = ${ampStr}${fnName}\\!\\left(2\\pi(${freqStr})x${phaseTerm}\\right)${shiftTerm}`;
}

export function computeIdentities(deg: number): IdentityCheck[] {
  const state = computeTrigState(deg);
  const rad = state.rad;
  const s = state.sin;
  const c = state.cos;

  // 1. Pythagorean
  const pythLhs = cleanZero(s * s + c * c);
  const pythRhs = 1;

  // 2. Quotient
  const quotLhs = state.tan;
  const quotRhs = state.isTanUndefined ? null : cleanZero(s / c);

  // 3. Double angle sine
  const dblSinLhs = cleanZero(Math.sin(2 * rad));
  const dblSinRhs = cleanZero(2 * s * c);

  // 4. Double angle cosine
  const dblCosLhs = cleanZero(Math.cos(2 * rad));
  const dblCosRhs = cleanZero(c * c - s * s);

  // 5. Complementary sine
  const compRad = degToRad(90 - deg);
  const compSinLhs = cleanZero(Math.sin(compRad));
  const compSinRhs = c;

  // 6. Complementary cosine
  const compCosLhs = cleanZero(Math.cos(compRad));
  const compCosRhs = s;

  const degLabel = `${deg.toFixed(1)}^\\circ`;

  return [
    {
      id: 'pythagorean',
      title: 'Pythagorean Identity',
      formulaTex: '\\sin^2(\\theta) + \\cos^2(\\theta) = 1',
      substitutedTex: `(${s.toFixed(3)})^2 + (${c.toFixed(3)})^2 = ${pythLhs.toFixed(6)}`,
      lhs: pythLhs,
      rhs: pythRhs,
      isUndefined: false,
      residual: Math.abs(pythLhs - pythRhs),
      verified: Math.abs(pythLhs - pythRhs) < 1e-6,
      explanation:
        'By the Pythagorean theorem on the unit circle right triangle, horizontal leg cos(θ) and vertical leg sin(θ) satisfy x² + y² = r² = 1 for every angle.',
    },
    {
      id: 'quotient',
      title: 'Quotient Identity',
      formulaTex: '\\tan(\\theta) = \\frac{\\sin(\\theta)}{\\cos(\\theta)}',
      substitutedTex: state.isTanUndefined
        ? `\\tan(${degLabel}) = \\frac{${s.toFixed(3)}}{0} \\;\\text{(Undefined)}`
        : `\\tan(${degLabel}) = \\frac{${s.toFixed(4)}}{${c.toFixed(4)}} = ${(quotRhs ?? 0).toFixed(4)}`,
      lhs: quotLhs,
      rhs: quotRhs,
      isUndefined: state.isTanUndefined,
      residual:
        quotLhs !== null && quotRhs !== null ? Math.abs(quotLhs - quotRhs) : null,
      verified:
        state.isTanUndefined ||
        (quotLhs !== null && quotRhs !== null && Math.abs(quotLhs - quotRhs) < 1e-5),
      explanation:
        'Tangent equals the slope of the terminal radius vector: rise (sin θ) divided by run (cos θ). Whenever cos(θ) = 0, division by zero creates a vertical asymptote.',
    },
    {
      id: 'double-sin',
      title: 'Double-Angle Sine',
      formulaTex: '\\sin(2\\theta) = 2\\sin(\\theta)\\cos(\\theta)',
      substitutedTex: `\\sin(${(2 * deg).toFixed(1)}^\\circ) = 2(${s.toFixed(3)})(${c.toFixed(3)}) = ${dblSinRhs.toFixed(4)}`,
      lhs: dblSinLhs,
      rhs: dblSinRhs,
      isUndefined: false,
      residual: Math.abs(dblSinLhs - dblSinRhs),
      verified: Math.abs(dblSinLhs - dblSinRhs) < 1e-6,
      explanation:
        'Doubling the angle rotates twice around the circle; the vertical height sin(2θ) combines both sin(θ)cos(θ) contributions from the angle addition formula sin(θ + θ).',
    },
    {
      id: 'double-cos',
      title: 'Double-Angle Cosine',
      formulaTex: '\\cos(2\\theta) = \\cos^2(\\theta) - \\sin^2(\\theta)',
      substitutedTex: `\\cos(${(2 * deg).toFixed(1)}^\\circ) = (${c.toFixed(3)})^2 - (${s.toFixed(3)})^2 = ${dblCosRhs.toFixed(4)}`,
      lhs: dblCosLhs,
      rhs: dblCosRhs,
      isUndefined: false,
      residual: Math.abs(dblCosLhs - dblCosRhs),
      verified: Math.abs(dblCosLhs - dblCosRhs) < 1e-6,
      explanation:
        'Derived from cos(θ + θ) = cos(θ)cos(θ) − sin(θ)sin(θ), showing how horizontal projection shifts as the angle doubles.',
    },
    {
      id: 'comp-sin',
      title: 'Complementary Sine (Co-Function)',
      formulaTex: '\\sin(90^\\circ - \\theta) = \\cos(\\theta)',
      substitutedTex: `\\sin(${(90 - deg).toFixed(1)}^\\circ) = \\cos(${degLabel}) = ${compSinLhs.toFixed(4)}`,
      lhs: compSinLhs,
      rhs: compSinRhs,
      isUndefined: false,
      residual: Math.abs(compSinLhs - compSinRhs),
      verified: Math.abs(compSinLhs - compSinRhs) < 1e-6,
      explanation:
        'Reflecting across the line y = x swaps the x and y coordinates, turning the sine of the complementary angle into the cosine of θ.',
    },
    {
      id: 'comp-cos',
      title: 'Complementary Cosine (Co-Function)',
      formulaTex: '\\cos(90^\\circ - \\theta) = \\sin(\\theta)',
      substitutedTex: `\\cos(${(90 - deg).toFixed(1)}^\\circ) = \\sin(${degLabel}) = ${compCosLhs.toFixed(4)}`,
      lhs: compCosLhs,
      rhs: compCosRhs,
      isUndefined: false,
      residual: Math.abs(compCosLhs - compCosRhs),
      verified: Math.abs(compCosLhs - compCosRhs) < 1e-6,
      explanation:
        'In a right triangle, the adjacent leg of one acute angle (90° − θ) is the opposite leg of the other acute angle θ.',
    },
  ];
}
