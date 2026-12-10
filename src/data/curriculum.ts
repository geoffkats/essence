export type ModuleId =
  | 'overview'
  | 'unit-circle'
  | 'ratios'
  | 'wave-lab'
  | 'tangent'
  | 'identities';

export interface GuidedActivity {
  id: string;
  title: string;
  instruction: string;
  targetDescription: string;
  presetParams?: Record<string, number | string | boolean>;
}

export interface ChallengeQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ModuleCurriculum {
  id: ModuleId;
  title: string;
  subtitle: string;
  objectives: string[];
  conceptSummary: string;
  keyFormulaTex: string;
  activities: GuidedActivity[];
  challenges: ChallengeQuestion[];
}

export const CURRICULUM: Record<ModuleId, ModuleCurriculum> = {
  overview: {
    id: 'overview',
    title: 'Laboratory Overview',
    subtitle: 'Unified Geometric, Harmonic & Spatial Trigonometry',
    objectives: [
      'Connect circular rotation on the unit circle to periodic oscillations in time and space.',
      'Inspect how orthogonal sine and cosine projections generate 3D helical waves.',
      'Navigate between the five specialized trigonometric simulation instruments.',
    ],
    conceptSummary:
      'Trigonometry bridges circular geometry and wave physics. A single rotating vector of unit radius projects horizontally onto cosine, vertically onto sine, and intersects the vertical tangent line x = 1 to define tangent. Unrolling that rotation through space forms a 3D harmonic ribbon.',
    keyFormulaTex: 'e^{i\\theta} = \\cos(\\theta) + i\\sin(\\theta)',
    activities: [
      {
        id: 'ov-1',
        title: 'Observe Orthogonality in 3D',
        instruction:
          'Orbit the 3D Harmonic Apparatus and toggle the Cosine & Sine Orthogonal Ribbons to observe the 90° phase offset between the horizontal and vertical components.',
        targetDescription: 'Set phase offset to π/2 and frequency ratio to 2.',
        presetParams: { freqRatio: 2, phaseOffsetDeg: 90 },
      },
      {
        id: 'ov-2',
        title: 'Harmonic Resonance Pattern',
        instruction:
          'Increase the harmonic frequency ratio to 3 to inspect how higher-order frequency multiples twist the parametric wave envelope.',
        targetDescription: 'Frequency ratio = 3, Amplitude = 1.2.',
        presetParams: { freqRatio: 3, amplitude: 1.2 },
      },
    ],
    challenges: [
      {
        id: 'ov-q1',
        prompt:
          'When a unit vector rotates smoothly at constant angular velocity, its vertical and horizontal projections trace which pair of curves?',
        options: [
          'Two identical sine waves with zero phase difference',
          'Sine and cosine waves separated by a 90° (π/2) phase shift',
          'Linear sawtooth waves with alternating signs',
          'Exponential decay curves centered at the origin',
        ],
        correctIndex: 1,
        explanation:
          'cos(θ) leads sin(θ) by π/2 radians (90°): when θ = 0, cos(0) = 1 while sin(0) = 0.',
      },
    ],
  },
  'unit-circle': {
    id: 'unit-circle',
    title: 'Unit Circle Simulator',
    subtitle: 'Coordinate Projection & Radian Geometry',
    objectives: [
      'Measure angles continuously from −360° to +360° in both degrees and radians.',
      'Interpret (cos θ, sin θ) as the exact horizontal and vertical projections of a unit radius.',
      'Identify sign patterns across Quadrants I–IV and detect undefined tangent angles.',
    ],
    conceptSummary:
      'On a circle of radius r = 1 centered at the origin, every angle θ locates a unique point P = (cos θ, sin θ). Negative angles rotate clockwise; positive angles rotate counterclockwise. Whenever cos(θ) = 0 (at ±90° and ±270°), tan(θ) = sin(θ)/cos(θ) becomes undefined.',
    keyFormulaTex: 'P(\\theta) = (\\cos\\theta,\\; \\sin\\theta), \\quad \\theta_{\\text{rad}} = \\theta^\\circ \\cdot \\frac{\\pi}{180^\\circ}',
    activities: [
      {
        id: 'uc-1',
        title: 'Equilateral Symmetry at 45°',
        instruction:
          'Set θ = 45° (π/4 rad). Verify that the horizontal cosine projection and vertical sine projection have identical lengths √2/2 ≈ 0.7071, making tan(45°) = 1.',
        targetDescription: 'θ = 45°',
        presetParams: { deg: 45 },
      },
      {
        id: 'uc-2',
        title: 'Quadrant II Sign Inversion',
        instruction:
          'Move to θ = 150° (5π/6 rad). Notice cosine becomes negative (−0.8660) while sine remains positive (+0.5000).',
        targetDescription: 'θ = 150°',
        presetParams: { deg: 150 },
      },
      {
        id: 'uc-3',
        title: 'Vertical Axis Singularity',
        instruction:
          'Step to θ = 90° (π/2 rad) and observe cos(90°) = 0, causing tan(90°) to report Undefined.',
        targetDescription: 'θ = 90°',
        presetParams: { deg: 90 },
      },
    ],
    challenges: [
      {
        id: 'uc-q1',
        prompt: 'In which quadrant are both sin(θ) and cos(θ) strictly negative?',
        options: ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV'],
        correctIndex: 2,
        explanation:
          'In Quadrant III (180° < θ < 270°), both x = cos(θ) and y = sin(θ) lie on the negative sides of their axes.',
      },
      {
        id: 'uc-q2',
        prompt: 'What is the exact radian equivalent of θ = −240°?',
        options: ['-4π/3 rad', '-3π/4 rad', '-5π/6 rad', '-2π/3 rad'],
        correctIndex: 0,
        explanation: '−240° × (π / 180°) simplifies by dividing numerator and denominator by 60 to −4π/3 rad.',
      },
    ],
  },
  ratios: {
    id: 'ratios',
    title: 'Trigonometric Ratios',
    subtitle: 'Right-Triangle Proportions & SOH-CAH-TOA',
    objectives: [
      'Relate angle θ and hypotenuse length c to the Opposite and Adjacent side lengths.',
      'Verify why sin(θ), cos(θ), and tan(θ) depend only on angle θ and remain invariant when scaling the hypotenuse.',
      'Observe the Pythagorean relationship Opposite² + Adjacent² = Hypotenuse² dynamically.',
    ],
    conceptSummary:
      'In any right-angled triangle, scaling the hypotenuse scales both legs proportionally. Because ratios divide one side by another, the scaling factor cancels out—proving that sin(θ), cos(θ), and tan(θ) are pure functions of the angle θ.',
    keyFormulaTex: '\\sin\\theta = \\frac{\\text{Opp}}{\\text{Hyp}},\\quad \\cos\\theta = \\frac{\\text{Adj}}{\\text{Hyp}},\\quad \\tan\\theta = \\frac{\\text{Opp}}{\\text{Adj}}',
    activities: [
      {
        id: 'rat-1',
        title: 'Scale Invariance Test',
        instruction:
          'Keep θ fixed at 30° and change the hypotenuse from 5 to 10. Confirm that Opposite doubles from 2.5 to 5.0 while sin(30°) stays exactly 0.5000.',
        targetDescription: 'θ = 30°, Hypotenuse = 10',
        presetParams: { angleDeg: 30, hypotenuse: 10 },
      },
      {
        id: 'rat-2',
        title: 'Classic 3-4-5 Right Triangle',
        instruction:
          'Load θ ≈ 36.87° and Hypotenuse = 5 to produce side lengths 3.00 and 4.00.',
        targetDescription: 'θ = 36.87°, Hypotenuse = 5',
        presetParams: { angleDeg: 36.87, hypotenuse: 5 },
      },
    ],
    challenges: [
      {
        id: 'rat-q1',
        prompt:
          'If a right triangle has an angle θ = 30° and hypotenuse 12, what is the length of the Opposite side?',
        options: ['6.00', '10.39', '6.93', '24.00'],
        correctIndex: 0,
        explanation: 'Opposite = Hypotenuse × sin(30°) = 12 × 0.5 = 6.00.',
      },
      {
        id: 'rat-q2',
        prompt:
          'When θ increases from 20° toward 70° with a constant hypotenuse, what happens to the Adjacent side?',
        options: [
          'It increases toward the hypotenuse length',
          'It decreases toward zero',
          'It remains constant',
          'It becomes negative',
        ],
        correctIndex: 1,
        explanation: 'Adjacent = c·cos(θ). As θ rises from 0° to 90°, cos(θ) decreases from 1 toward 0.',
      },
    ],
  },
  'wave-lab': {
    id: 'wave-lab',
    title: 'Wave Laboratory',
    subtitle: 'Harmonic Parameters, Phase & Superposition',
    objectives: [
      'Control amplitude A, frequency f (cycles per interval), phase shift φ (radians), and vertical displacement D.',
      'Compare two overlapping waveforms simultaneously in real time.',
      'Understand how positive phase shift φ shifts y = A sin(2πfx + φ) + D leftward.',
    ],
    conceptSummary:
      'In y = A fn(2πfx + φ) + D, x is measured in base cycles (1 cycle = 2π radians). Amplitude A scales vertical excursion, frequency f sets the number of cycles per unit x, φ (in radians) advances the phase leftward by φ/(2πf) cycles, and D shifts the centerline.',
    keyFormulaTex: 'y(x) = A\\sin(2\\pi f x + \\phi) + D',
    activities: [
      {
        id: 'wl-1',
        title: 'Quadrature Phase Equivalence',
        instruction:
          'Compare Wave 1 (sin with φ = +π/2) against Wave 2 (cos with φ = 0). Notice the two waveforms overlap identically.',
        targetDescription: 'Wave 1: sin, φ = π/2 · Wave 2: cos, φ = 0',
        presetParams: { preset: 'quadrature' },
      },
      {
        id: 'wl-2',
        title: 'Destructive Phase Opposition',
        instruction:
          'Load the Out-of-Phase preset (φ = π) to observe Wave 1 and Wave 2 cancel out at every point x.',
        targetDescription: 'Wave 1: sin, φ = 0 · Wave 2: sin, φ = π',
        presetParams: { preset: 'opposition' },
      },
    ],
    challenges: [
      {
        id: 'wl-q1',
        prompt:
          'For y = 2.5 sin(2π(2)x + π/2) − 1, what is the peak-to-trough vertical range of y?',
        options: ['From −2.5 to +2.5', 'From −3.5 to +1.5', 'From −1.0 to +4.0', 'From −1.5 to +3.5'],
        correctIndex: 1,
        explanation: 'Centerline D = −1 and amplitude A = 2.5 give minimum −1 − 2.5 = −3.5 and maximum −1 + 2.5 = +1.5.',
      },
      {
        id: 'wl-q2',
        prompt:
          'Increasing frequency f from 1.0 to 3.0 does what to the wave period T = 1/f?',
        options: [
          'Triples the period',
          'Compresses the period to one-third',
          'Shifts the wave upward by 3 units',
          'Triples the amplitude',
        ],
        correctIndex: 1,
        explanation: 'Period and frequency are reciprocals (T = 1/f), so tripling f packs three times as many cycles into the same horizontal span.',
      },
    ],
  },
  tangent: {
    id: 'tangent',
    title: 'Tangent Explorer',
    subtitle: 'Vertical Asymptotes & Geometric Slope',
    objectives: [
      'Visualize tan(θ) geometrically as the y-intercept of the extended radius line on x = 1.',
      'Understand why vertical asymptotes appear at odd multiples of 90° (π/2, 3π/2).',
      'Observe the sign flip from +∞ to −∞ across each vertical asymptote.',
    ],
    conceptSummary:
      'Geometrically, extending the unit circle radius vector until it hits the vertical tangent line x = 1 creates a similar right triangle of base 1 and height tan(θ). At θ = ±90° or ±270°, the radius vector points straight up or down—parallel to x = 1—so they never intersect and tan(θ) is undefined.',
    keyFormulaTex: '\\tan(\\theta) = \\frac{\\sin(\\theta)}{\\cos(\\theta)}, \\quad \\cos(\\theta) \\neq 0',
    activities: [
      {
        id: 'tan-1',
        title: 'Approach +90° from the Left',
        instruction:
          'Set θ = 84° and observe how steep the radius extension becomes as it shoots up the x = 1 line toward +∞.',
        targetDescription: 'θ = 84° (tan ≈ +9.51)',
        presetParams: { deg: 84 },
      },
      {
        id: 'tan-2',
        title: 'Cross the Asymptote to 96°',
        instruction:
          'Step across 90° to θ = 96°. Notice the value flips discontinuously from large positive to large negative (−9.51).',
        targetDescription: 'θ = 96° (tan ≈ −9.51)',
        presetParams: { deg: 96 },
      },
    ],
    challenges: [
      {
        id: 'tan-q1',
        prompt: 'Why is tan(90°) mathematically undefined?',
        options: [
          'Because sin(90°) equals zero',
          'Because cos(90°) equals zero, causing division by zero',
          'Because the unit circle radius becomes zero',
          'Because tangent is only defined for acute angles',
        ],
        correctIndex: 1,
        explanation: 'tan(θ) = sin(θ)/cos(θ). At 90°, sin(90°) = 1 and cos(90°) = 0, so the quotient 1/0 is undefined.',
      },
      {
        id: 'tan-q2',
        prompt: 'What is the fundamental period of y = tan(θ)?',
        options: ['90° (π/2)', '180° (π)', '270° (3π/2)', '360° (2π)'],
        correctIndex: 1,
        explanation: 'Adding 180° (π rad) negates both sin(θ) and cos(θ), leaving their ratio sin(θ)/cos(θ) unchanged.',
      },
    ],
  },
  identities: {
    id: 'identities',
    title: 'Trigonometric Identities',
    subtitle: 'Numerical Verification & Geometric Proofs',
    objectives: [
      'Test identities continuously across any angle θ ∈ [−360°, 360°].',
      'Compare left-hand side (LHS) and right-hand side (RHS) values numerically to 6 decimal places.',
      'Visualize why Pythagorean and Complementary identities hold via unit-circle symmetry.',
    ],
    conceptSummary:
      'Unlike conditional equations solved only by specific angles, trigonometric identities hold universally for every angle in their domain. Drag θ across all quadrants to verify that LHS and RHS match identically (up to floating-point machine epsilon).',
    keyFormulaTex: '\\sin^2\\theta + \\cos^2\\theta = 1, \\quad \\sin(2\\theta) = 2\\sin\\theta\\cos\\theta',
    activities: [
      {
        id: 'id-1',
        title: 'Verify Pythagorean Balance at 37°',
        instruction:
          'Select θ = 37° and watch the squared cosine and sine areas sum to exactly 1.000000.',
        targetDescription: 'θ = 37°',
        presetParams: { deg: 37 },
      },
      {
        id: 'id-2',
        title: 'Inspect Double-Angle Peak at 45°',
        instruction:
          'Move to θ = 45°. Since 2θ = 90°, observe sin(2θ) = 2(0.7071)(0.7071) = 1.0000 while cos(2θ) = 0.0000.',
        targetDescription: 'θ = 45°',
        presetParams: { deg: 45 },
      },
    ],
    challenges: [
      {
        id: 'id-q1',
        prompt: 'If sin(θ) = 0.6 and θ is in Quadrant I, what must cos²(θ) equal?',
        options: ['0.36', '0.40', '0.64', '0.80'],
        correctIndex: 2,
        explanation: 'Using sin²(θ) + cos²(θ) = 1: 0.6² + cos²(θ) = 1 → cos²(θ) = 1 − 0.36 = 0.64.',
      },
      {
        id: 'id-q2',
        prompt: 'Which expression is identically equal to sin(90° − θ)?',
        options: ['−sin(θ)', 'cos(θ)', 'tan(θ)', '1 − sin(θ)'],
        correctIndex: 1,
        explanation: 'Sine and cosine are co-functions: the sine of an angle equals the cosine of its complement (90° − θ).',
      },
    ],
  },
};
