export type LibraryCategory =
  | 'Calculus'
  | 'Linear Algebra'
  | 'Differential Equations'
  | 'Complex Analysis'
  | 'Trigonometry'
  | 'Vector Calculus'
  | 'Number Theory';

export interface LibraryEquation {
  id: string;
  title: string;
  category: LibraryCategory;
  latex: string;
  description: string;
  editableExample: string;
  casHint?: string;
  labConnection?: 'wave-lab' | 'unit-circle' | 'identities';
}

export const LIBRARY_CATEGORIES: LibraryCategory[] = [
  'Calculus',
  'Linear Algebra',
  'Differential Equations',
  'Complex Analysis',
  'Trigonometry',
  'Vector Calculus',
  'Number Theory',
];

export const EQUATION_LIBRARY: LibraryEquation[] = [
  // CALCULUS
  {
    id: 'calc-diff-poly',
    title: 'Polynomial Differentiation',
    category: 'Calculus',
    latex: 'f(x) = x^3 + 4x^2 - 5x + 7',
    description:
      'Power rule and linearity applied to a cubic polynomial; ideal for live step-by-step differentiation.',
    editableExample: 'f(x) = x^3 + 4x^2 - 5x + 7',
    casHint: 'Try Differentiate, Factor, or Evaluate at x = 2.',
  },
  {
    id: 'calc-int-parts',
    title: 'Trigonometric & Power Integration',
    category: 'Calculus',
    latex: '\\int \\left(3x^2 + \\sin(x)\\right) dx',
    description:
      'Indefinite integral combining power antiderivatives and trigonometric functions.',
    editableExample: '3x^2 + \\sin(x)',
    casHint: 'Select Integrate to see term-by-term antiderivative steps.',
  },
  {
    id: 'calc-partial',
    title: 'Heat Equation Partial Derivative',
    category: 'Calculus',
    latex: '\\frac{\\partial u}{\\partial t} = \\alpha \\frac{\\partial^2 u}{\\partial x^2}',
    description:
      'One-dimensional thermal diffusion PDE relating temporal rate of change to spatial curvature.',
    editableExample: '\\frac{\\partial u}{\\partial t} = \\alpha \\frac{\\partial^2 u}{\\partial x^2}',
  },
  {
    id: 'calc-double-int',
    title: 'Polar Multiple Integral',
    category: 'Calculus',
    latex: '\\iint_D e^{-(x^2+y^2)}\\,dx\\,dy = \\int_0^{2\\pi}\\int_0^R e^{-r^2}r\\,dr\\,d\\theta',
    description:
      'Gaussian integral over a circular disk evaluated using the polar Jacobian r dr dθ.',
    editableExample: '\\int_0^{2\\pi}\\int_0^R e^{-r^2}r\\,dr\\,d\\theta',
  },
  {
    id: 'calc-taylor',
    title: 'Taylor Series Expansion',
    category: 'Calculus',
    latex: 'f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(a)}{n!}(x-a)^n',
    description:
      'Infinite power series approximating a smooth function around expansion center a.',
    editableExample: '1 + x + \\frac{x^2}{2} + \\frac{x^3}{6} + \\frac{x^4}{24}',
  },
  {
    id: 'calc-maclaurin-sin',
    title: 'Maclaurin Series for sin(x)',
    category: 'Calculus',
    latex: '\\sin(x) = \\sum_{n=0}^{\\infty} \\frac{(-1)^n x^{2n+1}}{(2n+1)!} = x - \\frac{x^3}{6} + \\frac{x^5}{120}',
    description:
      'Odd-powered polynomial approximation of sin(x) centered at x = 0.',
    editableExample: 'x - \\frac{x^3}{6} + \\frac{x^5}{120}',
  },
  {
    id: 'calc-limit',
    title: 'Fundamental Trigonometric Limit',
    category: 'Calculus',
    latex: '\\lim_{x \\to 0} \\frac{\\sin(x)}{x} = 1',
    description:
      'Key analytical limit establishing that d/dx[sin(x)] = cos(x) in radians.',
    editableExample: '\\frac{\\sin(x)}{x}',
    casHint: 'Run Limit as x -> 0 to verify exact convergence to 1.',
  },

  // LINEAR ALGEBRA
  {
    id: 'la-mat-mult',
    title: '2×2 Matrix Transformation',
    category: 'Linear Algebra',
    latex: '\\begin{bmatrix} 2 & 1 \\\\ 1 & 3 \\end{bmatrix}',
    description:
      'Symmetric positive-definite 2×2 matrix transforming basis vectors in ℝ².',
    editableExample: '\\begin{bmatrix} 2 & 1 \\\\ 1 & 3 \\end{bmatrix}',
    casHint: 'Run Matrix Ops to compute determinant, trace, inverse, and eigenvalues.',
  },
  {
    id: 'la-det',
    title: '2×2 Determinant Formula',
    category: 'Linear Algebra',
    latex: '\\det(A) = \\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix} = ad - bc',
    description:
      'Signed area scaling factor of a 2D linear transformation.',
    editableExample: '\\begin{bmatrix} 4 & 2 \\\\ 1 & 3 \\end{bmatrix}',
  },
  {
    id: 'la-eigenvalue',
    title: 'Characteristic Eigenvalue Equation',
    category: 'Linear Algebra',
    latex: '\\det(A - \\lambda I) = 0',
    description:
      'Polynomial equation whose roots λ give the invariant scaling eigenvalues of operator A.',
    editableExample: '\\lambda^2 - 5\\lambda + 5 = 0',
    casHint: 'Run Solve to find exact eigenvalues λ.',
  },
  {
    id: 'la-eigenvector',
    title: 'Eigenvector Condition',
    category: 'Linear Algebra',
    latex: 'A\\mathbf{v} = \\lambda \\mathbf{v}',
    description:
      'Nonzero vectors v whose direction remains invariant under linear operator A.',
    editableExample: 'A\\mathbf{v} = \\lambda \\mathbf{v}',
  },
  {
    id: 'la-rotation',
    title: '2D Orthogonal Rotation Matrix',
    category: 'Linear Algebra',
    latex: 'R(\\theta) = \\begin{bmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{bmatrix}',
    description:
      'Unitary matrix rotating Euclidean vectors counterclockwise by angle θ with det = 1.',
    editableExample: '\\begin{bmatrix} 0.866 & -0.5 \\\\ 0.5 & 0.866 \\end{bmatrix}',
    labConnection: 'unit-circle',
  },

  // DIFFERENTIAL EQUATIONS
  {
    id: 'ode-first',
    title: 'First-Order Linear ODE',
    category: 'Differential Equations',
    latex: '\\frac{dy}{dt} + ky = 0 \\implies y(t) = y_0 e^{-kt}',
    description:
      'Exponential decay / growth model governed by proportional rate constant k.',
    editableExample: 'y_0 e^{-0.5x}',
  },
  {
    id: 'ode-harmonic',
    title: 'Second-Order Harmonic Oscillator',
    category: 'Differential Equations',
    latex: 'm\\frac{d^2x}{dt^2} + c\\frac{dx}{dt} + kx = 0',
    description:
      'Damped mechanical/electrical oscillation equation with characteristic quadratic roots.',
    editableExample: 'r^2 + 4r + 13 = 0',
    casHint: 'Run Solve for r to inspect complex conjugate damping roots.',
  },
  {
    id: 'ode-system',
    title: 'Coupled Linear ODE System',
    category: 'Differential Equations',
    latex: '\\begin{cases} \\dot{x} = ax + by \\\\ \\dot{y} = cx + dy \\end{cases}',
    description:
      'Planar dynamical system describing coupled phase-plane trajectories.',
    editableExample: '\\begin{cases} \\dot{x} = ax + by \\\\ \\dot{y} = cx + dy \\end{cases}',
  },
  {
    id: 'pde-schrodinger',
    title: 'Quantum Time-Independent Schrödinger Equation',
    category: 'Differential Equations',
    latex: '-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2} + V(x)\\psi(x) = E\\psi(x)',
    description:
      'Fundamental eigenvalue PDE in quantum mechanics studied by Prof. Kato Geoffrey for stationary wavefunctions ψ(x).',
    editableExample: '-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2} + V(x)\\psi(x) = E\\psi(x)',
  },
  {
    id: 'ode-laplace',
    title: 'Laplace Transform Integral',
    category: 'Differential Equations',
    latex: '\\mathcal{L}\\{f(t)\\}(s) = \\int_0^{\\infty} f(t)e^{-st}\\,dt',
    description:
      'Integral transform converting linear differential equations into algebraic s-domain equations.',
    editableExample: '\\mathcal{L}\\{f(t)\\}(s) = \\int_0^{\\infty} f(t)e^{-st}\\,dt',
  },

  // COMPLEX ANALYSIS
  {
    id: 'ca-euler',
    title: "Euler's Complex Formula",
    category: 'Complex Analysis',
    latex: 'e^{i\\theta} = \\cos(\\theta) + i\\sin(\\theta)',
    description:
      'Unifies complex exponentials with unit-circle trigonometry; connects directly to the Unit Circle simulator.',
    editableExample: 'e^{i\\theta} = \\cos(\\theta) + i\\sin(\\theta)',
    labConnection: 'unit-circle',
  },
  {
    id: 'ca-analytic',
    title: 'Holomorphic Complex Mapping',
    category: 'Complex Analysis',
    latex: 'f(z) = z^2 + 2z + 1',
    description:
      'Analytic complex polynomial satisfying the Cauchy-Riemann equations across ℂ.',
    editableExample: 'x^2 + 2x + 1',
    casHint: 'Run Factor or Differentiate to inspect roots and critical points.',
  },
  {
    id: 'ca-cauchy',
    title: 'Cauchy Integral Theorem',
    category: 'Complex Analysis',
    latex: '\\oint_{\\gamma} f(z)\\,dz = 0',
    description:
      'For any holomorphic function f on a simply connected domain, closed contour integrals vanish identically.',
    editableExample: '\\oint_{\\gamma} f(z)\\,dz = 0',
  },
  {
    id: 'ca-residue',
    title: 'Residue Theorem',
    category: 'Complex Analysis',
    latex: '\\oint_{\\gamma} f(z)\\,dz = 2\\pi i \\sum_{k=1}^{n} \\operatorname{Res}(f, z_k)',
    description:
      'Evaluates meromorphic contour integrals via poles enclosed inside oriented contour γ.',
    editableExample: '\\oint_{\\gamma} f(z)\\,dz = 2\\pi i \\sum_{k=1}^{n} \\operatorname{Res}(f, z_k)',
  },

  // TRIGONOMETRY
  {
    id: 'trig-pyth',
    title: 'Pythagorean Identity',
    category: 'Trigonometry',
    latex: '\\sin^2(\\theta) + \\cos^2(\\theta) = 1',
    description:
      'Fundamental unit-circle invariant verified across all angles θ.',
    editableExample: '\\sin(x)^2 + \\cos(x)^2',
    casHint: 'Try Simplify or connect to the Identities simulator.',
    labConnection: 'identities',
  },
  {
    id: 'trig-double',
    title: 'Double-Angle Identities',
    category: 'Trigonometry',
    latex: '\\sin(2\\theta) = 2\\sin(\\theta)\\cos(\\theta), \\quad \\cos(2\\theta) = \\cos^2(\\theta) - \\sin^2(\\theta)',
    description:
      'Exact angle-doubling identities linking harmonic frequency multipliers.',
    editableExample: '2\\sin(x)\\cos(x)',
    labConnection: 'identities',
  },
  {
    id: 'trig-wave',
    title: 'Parametric Harmonic Wave',
    category: 'Trigonometry',
    latex: 'y = A\\sin(2\\pi f x + \\phi)',
    description:
      'Editable amplitude A, frequency f, and phase φ synced with the Wave Laboratory.',
    editableExample: 'y = 1.5\\sin(2\\pi \\cdot 1.0 x + 0.0)',
    labConnection: 'wave-lab',
  },
  {
    id: 'trig-fourier',
    title: 'Fourier Series Decomposition',
    category: 'Trigonometry',
    latex: 'f(x) = \\frac{a_0}{2} + \\sum_{n=1}^{\\infty} \\left(a_n\\cos(nx) + b_n\\sin(nx)\\right)',
    description:
      'Decomposes any periodic waveform into orthogonal sine and cosine harmonics.',
    editableExample: '\\sin(x) + \\frac{1}{3}\\sin(3x) + \\frac{1}{5}\\sin(5x)',
  },
  {
    id: 'trig-inv',
    title: 'Inverse Trigonometric Derivative',
    category: 'Trigonometry',
    latex: '\\frac{d}{dx}\\arctan(x) = \\frac{1}{1+x^2}',
    description:
      'Connects inverse tangent slope to a rational algebraic function.',
    editableExample: '\\operatorname{atan}(x)',
    casHint: 'Run Differentiate to verify 1/(1+x²).',
  },

  // VECTOR CALCULUS
  {
    id: 'vc-grad',
    title: 'Gradient Vector Field',
    category: 'Vector Calculus',
    latex: '\\nabla f = \\frac{\\partial f}{\\partial x}\\hat{\\imath} + \\frac{\\partial f}{\\partial y}\\hat{\\jmath} + \\frac{\\partial f}{\\partial z}\\hat{k}',
    description:
      'Points in the direction of steepest ascent of scalar potential f(x, y, z).',
    editableExample: '\\nabla f = \\frac{\\partial f}{\\partial x}\\hat{\\imath} + \\frac{\\partial f}{\\partial y}\\hat{\\jmath} + \\frac{\\partial f}{\\partial z}\\hat{k}',
  },
  {
    id: 'vc-div',
    title: 'Divergence of Vector Field',
    category: 'Vector Calculus',
    latex: '\\nabla \\cdot \\mathbf{F} = \\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z}',
    description:
      'Measures net outward flux density per unit volume at a point.',
    editableExample: '\\nabla \\cdot \\mathbf{F} = \\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z}',
  },
  {
    id: 'vc-curl',
    title: 'Curl Determinant Form',
    category: 'Vector Calculus',
    latex: '\\nabla \\times \\mathbf{F} = \\begin{vmatrix} \\hat{\\imath} & \\hat{\\jmath} & \\hat{k} \\\\ \\partial_x & \\partial_y & \\partial_z \\\\ F_x & F_y & F_z \\end{vmatrix}',
    description:
      'Quantifies infinitesimal rotation / vorticity of a 3D vector field.',
    editableExample: '\\nabla \\times \\mathbf{F} = \\begin{vmatrix} \\hat{\\imath} & \\hat{\\jmath} & \\hat{k} \\\\ \\partial_x & \\partial_y & \\partial_z \\\\ F_x & F_y & F_z \\end{vmatrix}',
  },
  {
    id: 'vc-stokes',
    title: "Stokes' Theorem",
    category: 'Vector Calculus',
    latex: '\\oint_{\\partial S} \\mathbf{F} \\cdot d\\mathbf{r} = \\iint_S (\\nabla \\times \\mathbf{F}) \\cdot d\\mathbf{S}',
    description:
      'Equates boundary circulation around ∂S to surface flux of the curl across S.',
    editableExample: '\\oint_{\\partial S} \\mathbf{F} \\cdot d\\mathbf{r} = \\iint_S (\\nabla \\times \\mathbf{F}) \\cdot d\\mathbf{S}',
  },
  {
    id: 'vc-div-thm',
    title: 'Gauss Divergence Theorem',
    category: 'Vector Calculus',
    latex: '\\iiint_V (\\nabla \\cdot \\mathbf{F})\\,dV = \\oiint_{\\partial V} \\mathbf{F} \\cdot d\\mathbf{S}',
    description:
      'Relates volume integral of divergence inside V to total flux through closed boundary ∂V.',
    editableExample: '\\iiint_V (\\nabla \\cdot \\mathbf{F})\\,dV = \\oiint_{\\partial V} \\mathbf{F} \\cdot d\\mathbf{S}',
  },

  // NUMBER THEORY
  {
    id: 'nt-euler-prod',
    title: 'Euler Prime Product & Riemann Zeta',
    category: 'Number Theory',
    latex: '\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s} = \\prod_{p\\text{ prime}} \\frac{1}{1 - p^{-s}}',
    description:
      'Links analytic summation over integers to the infinite product over prime numbers.',
    editableExample: '\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s} = \\prod_{p\\text{ prime}} \\frac{1}{1 - p^{-s}}',
  },
  {
    id: 'nt-fermat',
    title: "Fermat's Little Theorem",
    category: 'Number Theory',
    latex: 'a^{p-1} \\equiv 1 \\pmod{p}',
    description:
      'For any prime p and integer a not divisible by p, a^(p−1) leaves remainder 1 mod p.',
    editableExample: 'a^{p-1} \\equiv 1 \\pmod{p}',
  },
  {
    id: 'nt-congruence',
    title: 'Chinese Remainder Congruence System',
    category: 'Number Theory',
    latex: '\\begin{cases} x \\equiv a_1 \\pmod{n_1} \\\\ x \\equiv a_2 \\pmod{n_2} \\end{cases}',
    description:
      'System of modular congruences yielding a unique solution modulo n₁n₂ when gcd(n₁, n₂) = 1.',
    editableExample: '\\begin{cases} x \\equiv a_1 \\pmod{n_1} \\\\ x \\equiv a_2 \\pmod{n_2} \\end{cases}',
  },
  {
    id: 'nt-fib',
    title: 'Fibonacci Closed-Form (Binet Formula)',
    category: 'Number Theory',
    latex: 'F_n = \\frac{1}{\\sqrt{5}}\\left[\\left(\\frac{1+\\sqrt{5}}{2}\\right)^n - \\left(\\frac{1-\\sqrt{5}}{2}\\right)^n\\right]',
    description:
      'Expresses the integer Fibonacci recurrence exactly using irrational golden ratio powers.',
    editableExample: '((1+sqrt(5))/2)^6 / sqrt(5)',
    casHint: 'Evaluate numerically to observe rapid convergence toward F₆ = 8.',
  },
];
