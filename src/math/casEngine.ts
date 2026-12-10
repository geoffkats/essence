import nerdamer from 'nerdamer';
import * as math from 'mathjs';

export type CasOperation =
  | 'differentiate'
  | 'integrate'
  | 'simplify'
  | 'factor'
  | 'expand'
  | 'solve'
  | 'evaluate'
  | 'limit'
  | 'matrix';

export interface DerivationStep {
  title: string;
  latex: string;
  explanation: string;
}

export interface CasResult {
  ok: boolean;
  operation: CasOperation;
  inputExpr: string;
  symbolicText: string;
  symbolicLatex: string;
  numericApprox: string | null;
  limitationNote?: string;
  error?: string;
  steps: DerivationStep[];
}

/**
 * Normalizes a user LaTeX string into an expression string acceptable by Nerdamer & mathjs.
 * Preserves `lhs = rhs` when present, or strips function signature `f(x) = ...`.
 */
export function parseLatexInput(rawLatex: string): {
  fullExpr: string;
  rhsExpr: string;
  lhsLabel: string | null;
  hasEquation: boolean;
  isMatrix: boolean;
  matrixRows: number[][] | null;
} {
  const cleaned = rawLatex
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\\displaystyle/g, '')
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\quad/g, ' ')
    .trim();

  // Check for LaTeX matrix environments (\begin{bmatrix}...\end{bmatrix} etc.)
  const matrixMatch = cleaned.match(
    /\\begin\{[bpvV]?matrix\}([\s\S]*?)\\end\{[bpvV]?matrix\}/
  );
  if (matrixMatch) {
    const body = matrixMatch[1];
    const rows = body
      .split(/\\\\/)
      .map((r) => r.trim())
      .filter(Boolean)
      .map((row) =>
        row.split('&').map((cell) => {
          try {
            const val = math.evaluate(
              nerdamer.convertFromLaTeX(cell.trim()).toString()
            );
            return typeof val === 'number' && Number.isFinite(val) ? val : NaN;
          } catch {
            return NaN;
          }
        })
      );
    const validMatrix =
      rows.length > 0 &&
      rows.every((r) => r.length === rows[0].length && r.every((n) => !Number.isNaN(n)));
    return {
      fullExpr: cleaned,
      rhsExpr: cleaned,
      lhsLabel: null,
      hasEquation: false,
      isMatrix: true,
      matrixRows: validMatrix ? rows : null,
    };
  }

  // Handle equations like f(x) = x^3 + 4x^2 - 5x + 7 or y = ...
  const eqIndex = cleaned.indexOf('=');
  let lhsLabel: string | null = null;
  let targetLatex = cleaned;
  let hasEquation = false;

  if (eqIndex !== -1) {
    const lhsRaw = cleaned.slice(0, eqIndex).trim();
    const rhsRaw = cleaned.slice(eqIndex + 1).trim();
    if (/^[a-zA-Z]\\?\(?[a-zA-Z0-9,\s]*\)?$/.test(lhsRaw) || /^[a-zA-Z]$/.test(lhsRaw)) {
      lhsLabel = lhsRaw;
      targetLatex = rhsRaw;
    } else {
      hasEquation = true;
    }
  }

  const convertSide = (ltx: string): string => {
    const pre = ltx
      .replace(/\\theta/g, 'theta')
      .replace(/\\phi/g, 'phi')
      .replace(/\\alpha/g, 'alpha')
      .replace(/\\beta/g, 'beta')
      .replace(/\\omega/g, 'omega')
      .replace(/\\pi/g, 'pi')
      .replace(/\\cdot/g, '*')
      .replace(/\\times/g, '*')
      .replace(/\\operatorname\{([a-zA-Z]+)\}/g, '$1');

    try {
      return nerdamer.convertFromLaTeX(pre).toString();
    } catch {
      return pre
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '(($1)/($2))')
        .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
        .replace(/\\([a-zA-Z]+)/g, '$1')
        .replace(/\{/g, '(')
        .replace(/\}/g, ')');
    }
  };

  if (hasEquation) {
    const lhsExpr = convertSide(cleaned.slice(0, eqIndex).trim());
    const rhsExpr = convertSide(cleaned.slice(eqIndex + 1).trim());
    return {
      fullExpr: `${lhsExpr}=${rhsExpr}`,
      rhsExpr: `(${lhsExpr})-(${rhsExpr})`,
      lhsLabel: null,
      hasEquation: true,
      isMatrix: false,
      matrixRows: null,
    };
  }

  const expr = convertSide(targetLatex);
  return {
    fullExpr: expr,
    rhsExpr: expr,
    lhsLabel,
    hasEquation: false,
    isMatrix: false,
    matrixRows: null,
  };
}

function entityToTex(entity: ReturnType<typeof nerdamer>): string {
  try {
    if ('toTeX' in entity && typeof entity.toTeX === 'function') {
      return entity.toTeX();
    }
    return nerdamer.convertToTeX(entity.text());
  } catch {
    return entity.text();
  }
}

function safeToTex(exprStr: string): string {
  try {
    return entityToTex(nerdamer(exprStr));
  } catch {
    try {
      return nerdamer.convertToTeX(exprStr);
    } catch {
      return exprStr;
    }
  }
}

function tryNumericEval(exprStr: string, scope: Record<string, number>): string | null {
  try {
    const val = math.evaluate(exprStr, scope);
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Number.isInteger(val) ? String(val) : val.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    }
    if (val && typeof val === 'object' && 're' in val && 'im' in val) {
      const c = val as { re: number; im: number };
      const sign = c.im >= 0 ? '+' : '-';
      return `${c.re.toFixed(4)} ${sign} ${Math.abs(c.im).toFixed(4)}i`;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Splits a top-level polynomial/expression string into additive terms for transparent step-by-step calculus.
 */
function splitTopLevelTerms(expr: string): string[] {
  const terms: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (depth === 0 && i > 0 && (ch === '+' || ch === '-') && expr[i - 1] !== '^' && expr[i - 1] !== '*') {
      terms.push(expr.slice(start, i).trim());
      start = i;
    }
  }
  const tail = expr.slice(start).trim();
  if (tail) terms.push(tail);
  return terms.filter(Boolean);
}

export function runCasOperation(
  operation: CasOperation,
  rawLatex: string,
  options: {
    variable?: string;
    evalPoint?: number;
    limitPoint?: string;
  } = {}
): CasResult {
  const variable = options.variable || 'x';
  const evalPoint = options.evalPoint ?? 2;
  const limitPoint = options.limitPoint ?? '0';

  if (!rawLatex.trim()) {
    return {
      ok: false,
      operation,
      inputExpr: '',
      symbolicText: '',
      symbolicLatex: '',
      numericApprox: null,
      error: 'Enter an expression or select an equation before running an operation.',
      steps: [],
    };
  }

  const parsed = parseLatexInput(rawLatex);

  // Matrix Computation via math.js
  if (operation === 'matrix' || parsed.isMatrix) {
    if (!parsed.matrixRows) {
      return {
        ok: false,
        operation: 'matrix',
        inputExpr: rawLatex,
        symbolicText: '',
        symbolicLatex: '',
        numericApprox: null,
        limitationNote:
          'Matrix operations require numeric entries inside a LaTeX matrix (e.g., \\begin{bmatrix} 2 & 1 \\\\ 1 & 3 \\end{bmatrix}).',
        error: 'Could not parse a numeric matrix from the current expression.',
        steps: [],
      };
    }

    try {
      const m = parsed.matrixRows;
      const rows = m.length;
      const cols = m[0].length;
      if (rows !== cols) {
        const trans = math.transpose(m) as number[][];
        const transTex = `\\begin{bmatrix}${trans.map((r) => r.join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;
        return {
          ok: true,
          operation: 'matrix',
          inputExpr: rawLatex,
          symbolicText: `Dimensions ${rows}×${cols} (non-square); Transpose computed`,
          symbolicLatex: `A^{T} = ${transTex}`,
          numericApprox: `${rows}×${cols} rectangular matrix`,
          limitationNote:
            'Determinant, inverse, and eigenvalues are only defined for square matrices.',
          steps: [
            {
              title: 'Matrix Dimensions',
              latex: `A \\in \\mathbb{R}^{${rows}\\times ${cols}}`,
              explanation: `Identified a ${rows}-by-${cols} rectangular matrix.`,
            },
            {
              title: 'Transpose',
              latex: `A^{T} = ${transTex}`,
              explanation: 'Swapped rows and columns to compute the matrix transpose.',
            },
          ],
        };
      }

      const det = math.det(m);
      const trace = Number(math.trace(m));
      const inv =
        Math.abs(det) > 1e-10 ? (math.inv(m) as number[][]) : null;

      let eigTex = '';
      try {
        const eigs = math.eigs(m);
        const vals = (eigs.values as Array<number | { re: number; im: number }>).map(
          (v) =>
            typeof v === 'number'
              ? v.toFixed(4).replace(/\.?0+$/, '')
              : `${v.re.toFixed(3)}${v.im >= 0 ? '+' : '-'}${Math.abs(v.im).toFixed(3)}i`
        );
        eigTex = `\\lambda \\in \\left\\{${vals.join(',\\; ')}\\right\\}`;
      } catch {
        eigTex = '\\text{Eigenvalues require real/diagonalizable form}';
      }

      const invTex = inv
        ? `A^{-1} = \\begin{bmatrix}${inv
            .map((r) => r.map((n) => n.toFixed(3).replace(/\.?0+$/, '')).join(' & '))
            .join(' \\\\ ')}\\end{bmatrix}`
        : 'A^{-1} \\text{ does not exist (}\\det A = 0\\text{)}';

      return {
        ok: true,
        operation: 'matrix',
        inputExpr: rawLatex,
        symbolicText: `det(A) = ${det.toFixed(4).replace(/\.?0+$/, '')}, tr(A) = ${trace}`,
        symbolicLatex: `\\det(A) = ${det.toFixed(4).replace(/\.?0+$/, '')}, \\quad ${eigTex}`,
        numericApprox: `det = ${det.toFixed(6)}, trace = ${trace.toFixed(6)}`,
        steps: [
          {
            title: 'Input Square Matrix',
            latex: rawLatex,
            explanation: `Parsed a ${rows}×${cols} square matrix for linear algebra analysis.`,
          },
          {
            title: 'Determinant & Trace',
            latex: `\\det(A) = ${det.toFixed(4).replace(/\.?0+$/, '')}, \\quad \\operatorname{tr}(A) = ${trace}`,
            explanation:
              'Determinant measures oriented area/volume scaling; trace equals the sum of diagonal entries (and sum of eigenvalues).',
          },
          {
            title: 'Eigenvalues',
            latex: eigTex,
            explanation: 'Computed roots of the characteristic polynomial det(A − λI) = 0.',
          },
          {
            title: 'Matrix Inverse',
            latex: invTex,
            explanation:
              inv
                ? 'Since det(A) ≠ 0, A is invertible.'
                : 'Matrix is singular because det(A) = 0.',
          },
        ],
      };
    } catch (err) {
      return {
        ok: false,
        operation: 'matrix',
        inputExpr: rawLatex,
        symbolicText: '',
        symbolicLatex: '',
        numericApprox: null,
        error: err instanceof Error ? err.message : 'Matrix calculation failed.',
        steps: [],
      };
    }
  }

  const expr = parsed.rhsExpr;
  if (!expr) {
    return {
      ok: false,
      operation,
      inputExpr: rawLatex,
      symbolicText: '',
      symbolicLatex: '',
      numericApprox: null,
      error: 'Unable to parse mathematical expression.',
      steps: [],
    };
  }

  try {
    if (operation === 'differentiate') {
      const result = nerdamer(`diff(${expr}, ${variable})`);
      const resStr = result.text();
      const resTex = entityToTex(result);
      const inputTex = safeToTex(expr);
      const terms = splitTopLevelTerms(expr);

      const termDerivPairs = terms.map((t) => {
        const cleanTerm = t.startsWith('+') ? t.slice(1).trim() : t;
        const dTerm = nerdamer(`diff(${cleanTerm}, ${variable})`);
        return {
          origTex: safeToTex(cleanTerm),
          derivTex: entityToTex(dTerm),
        };
      });

      const approxVal = tryNumericEval(resStr, { [variable]: evalPoint });

      const steps: DerivationStep[] = [
        {
          title: '1. Original Expression',
          latex: parsed.lhsLabel ? `${parsed.lhsLabel} = ${inputTex}` : inputTex,
          explanation: `Identify the target function to differentiate with respect to ${variable}.`,
        },
        {
          title: '2. Apply Linearity of Differentiation',
          latex: `\\frac{d}{d${variable}}\\left[${inputTex}\\right] = ${termDerivPairs
            .map((p) => `\\frac{d}{d${variable}}\\left(${p.origTex}\\right)`)
            .join(' + ')}`,
          explanation:
            'Differentiation distributes across sums and differences, with constant multiples factored out.',
        },
        {
          title: '3. Differentiate Each Term',
          latex: termDerivPairs
            .map((p) => `\\frac{d}{d${variable}}(${p.origTex}) = ${p.derivTex}`)
            .join(', \\quad '),
          explanation:
            'Apply the power rule d/dx[xⁿ] = n·xⁿ⁻¹, trigonometric rules, or chain/product rules to each component.',
        },
        {
          title: '4. Final Simplified Derivative',
          latex: `\\frac{d}{d${variable}}\\left(${inputTex}\\right) = ${resTex}`,
          explanation: 'Combine the differentiated terms into final canonical form.',
        },
      ];

      return {
        ok: true,
        operation,
        inputExpr: expr,
        symbolicText: resStr,
        symbolicLatex: resTex,
        numericApprox: approxVal !== null ? `At ${variable} = ${evalPoint}: ${approxVal}` : null,
        steps,
      };
    }

    if (operation === 'integrate') {
      const result = nerdamer(`integrate(${expr}, ${variable})`);
      const resStr = result.text();
      if (resStr.includes('integrate(')) {
        return {
          ok: false,
          operation,
          inputExpr: expr,
          symbolicText: resStr,
          symbolicLatex: `\\int ${safeToTex(expr)} \\, d${variable}`,
          numericApprox: null,
          limitationNote:
            'No elementary closed-form antiderivative was found by Nerdamer for this expression. Use numerical quadrature for definite bounds.',
          error: 'Symbolic integration unsupported in elementary closed form for this integrand.',
          steps: [],
        };
      }

      const resTex = `${entityToTex(result)} + C`;
      const inputTex = safeToTex(expr);
      const terms = splitTopLevelTerms(expr);
      const termIntPairs = terms.map((t) => {
        const cleanTerm = t.startsWith('+') ? t.slice(1).trim() : t;
        const iTerm = nerdamer(`integrate(${cleanTerm}, ${variable})`);
        return {
          origTex: safeToTex(cleanTerm),
          intTex: entityToTex(iTerm),
        };
      });

      const approxVal = tryNumericEval(resStr, { [variable]: evalPoint });

      const steps: DerivationStep[] = [
        {
          title: '1. Integrand Setup',
          latex: `\\int \\left(${inputTex}\\right)\\,d${variable}`,
          explanation: `Set up the indefinite integral with respect to ${variable}.`,
        },
        {
          title: '2. Linearity of Integration',
          latex: termIntPairs
            .map((p) => `\\int ${p.origTex}\\,d${variable}`)
            .join(' + '),
          explanation: 'Split the integral across summed terms.',
        },
        {
          title: '3. Term-by-Term Antiderivatives',
          latex: termIntPairs
            .map((p) => `\\int ${p.origTex}\\,d${variable} = ${p.intTex}`)
            .join(', \\quad '),
          explanation:
            'Apply reverse power rule ∫xⁿ dx = xⁿ⁺¹/(n+1) (n ≠ −1) and standard antiderivatives.',
        },
        {
          title: '4. Final General Antiderivative',
          latex: `F(${variable}) = ${resTex}`,
          explanation: 'Include the arbitrary constant of integration C ∈ ℝ.',
        },
      ];

      return {
        ok: true,
        operation,
        inputExpr: expr,
        symbolicText: `${resStr} + C`,
        symbolicLatex: resTex,
        numericApprox:
          approxVal !== null
            ? `Antiderivative F(${evalPoint}) − C ≈ ${approxVal}`
            : null,
        steps,
      };
    }

    if (operation === 'simplify') {
      const result = nerdamer(`simplify(${expr})`);
      const resStr = result.text();
      const resTex = entityToTex(result);
      const inputTex = safeToTex(expr);
      const approxVal = tryNumericEval(resStr, { [variable]: evalPoint });

      return {
        ok: true,
        operation,
        inputExpr: expr,
        symbolicText: resStr,
        symbolicLatex: resTex,
        numericApprox: approxVal !== null ? `At ${variable} = ${evalPoint}: ${approxVal}` : null,
        steps: [
          {
            title: '1. Original Expression',
            latex: inputTex,
            explanation: 'Begin with the unsimplified algebraic or rational expression.',
          },
          {
            title: '2. Canonical Reduction',
            latex: `${inputTex} = ${resTex}`,
            explanation: 'Cancel common factors, combine like terms, and reduce fractions.',
          },
        ],
      };
    }

    if (operation === 'factor') {
      const result = nerdamer(`factor(${expr})`);
      const resStr = result.text();
      const resTex = entityToTex(result);
      const inputTex = safeToTex(expr);
      const approxVal = tryNumericEval(resStr, { [variable]: evalPoint });

      return {
        ok: true,
        operation,
        inputExpr: expr,
        symbolicText: resStr,
        symbolicLatex: resTex,
        numericApprox: approxVal !== null ? `At ${variable} = ${evalPoint}: ${approxVal}` : null,
        steps: [
          {
            title: '1. Original Polynomial / Expression',
            latex: inputTex,
            explanation: 'Inspect polynomial degree and common factors.',
          },
          {
            title: '2. Factored Form',
            latex: `${inputTex} = ${resTex}`,
            explanation:
              'Decompose into irreducible factors over the rationals/integers.',
          },
        ],
      };
    }

    if (operation === 'expand') {
      const result = nerdamer(`expand(${expr})`);
      const resStr = result.text();
      const resTex = entityToTex(result);
      const inputTex = safeToTex(expr);
      const approxVal = tryNumericEval(resStr, { [variable]: evalPoint });

      return {
        ok: true,
        operation,
        inputExpr: expr,
        symbolicText: resStr,
        symbolicLatex: resTex,
        numericApprox: approxVal !== null ? `At ${variable} = ${evalPoint}: ${approxVal}` : null,
        steps: [
          {
            title: '1. Factored / Nested Expression',
            latex: inputTex,
            explanation: 'Prepare products and powers for distribution.',
          },
          {
            title: '2. Expanded Polynomial Sum',
            latex: `${inputTex} = ${resTex}`,
            explanation: 'Distribute all products and collect powers into expanded sum.',
          },
        ],
      };
    }

    if (operation === 'solve') {
      const eqToSolve = parsed.hasEquation ? parsed.fullExpr : `${expr}=0`;
      const sol = nerdamer(`solve(${eqToSolve}, ${variable})`);
      const solStr = sol.text();
      let solTex = solStr;
      try {
        solTex = nerdamer.convertToTeX(solStr);
      } catch {
        solTex = solStr;
      }

      return {
        ok: true,
        operation,
        inputExpr: eqToSolve,
        symbolicText: `${variable} = ${solStr}`,
        symbolicLatex: `${variable} \\in ${solTex}`,
        numericApprox: tryNumericEval(solStr.replace(/[{}]/g, '').split(',')[0] || '', {}),
        steps: [
          {
            title: '1. Equation Setup',
            latex: rawLatex.includes('=') ? rawLatex : `${safeToTex(expr)} = 0`,
            explanation: `Solve symbolically for unknown variable ${variable}.`,
          },
          {
            title: '2. Exact Solution Set',
            latex: `${variable} \\in ${solTex}`,
            explanation: 'Isolate roots analytically using symbolic solver.',
          },
        ],
      };
    }

    if (operation === 'limit') {
      const lim = nerdamer(`limit(${expr}, ${variable}, ${limitPoint})`);
      const resStr = lim.text();
      if (resStr.includes('limit(')) {
        return {
          ok: false,
          operation,
          inputExpr: expr,
          symbolicText: resStr,
          symbolicLatex: `\\lim_{${variable} \\to ${limitPoint}} ${safeToTex(expr)}`,
          numericApprox: null,
          limitationNote:
            'Symbolic limit evaluation is unsupported for this form. Inspect values near the limit point numerically.',
          error: 'Could not determine closed-form symbolic limit.',
          steps: [],
        };
      }
      const resTex = entityToTex(lim);
      const approxVal = tryNumericEval(resStr, {});

      return {
        ok: true,
        operation,
        inputExpr: expr,
        symbolicText: resStr,
        symbolicLatex: `\\lim_{${variable} \\to ${limitPoint}} ${safeToTex(expr)} = ${resTex}`,
        numericApprox: approxVal,
        steps: [
          {
            title: '1. Limit Formulation',
            latex: `\\lim_{${variable} \\to ${limitPoint}} \\left(${safeToTex(expr)}\\right)`,
            explanation: `Analyze asymptotic behavior as ${variable} approaches ${limitPoint}.`,
          },
          {
            title: '2. Evaluated Limit',
            latex: `= ${resTex}`,
            explanation: 'Apply algebraic cancellation / L’Hôpital analytical limit evaluation.',
          },
        ],
      };
    }

    // Exact Symbolic Substitution vs Numerical Approximation ('evaluate')
    const exactObj = nerdamer(expr, { [variable]: String(evalPoint) });
    const exactStr = exactObj.text();
    const exactTex = entityToTex(exactObj);
    const numericVal = tryNumericEval(expr, { [variable]: evalPoint });

    return {
      ok: true,
      operation: 'evaluate',
      inputExpr: expr,
      symbolicText: exactStr,
      symbolicLatex: exactTex,
      numericApprox: numericVal,
      steps: [
        {
          title: `1. Substitute ${variable} = ${evalPoint}`,
          latex: safeToTex(expr),
          explanation: `Replace ${variable} with ${evalPoint} in the symbolic expression.`,
        },
        {
          title: '2. Exact Symbolic vs Numerical Value',
          latex: `\\text{Exact: } ${exactTex} \\quad \\approx \\quad ${numericVal ?? exactStr}`,
          explanation:
            'Exact symbolic arithmetic preserves radicals and π; floating-point evaluation gives a decimal approximation.',
        },
      ],
    };
  } catch (err) {
    return {
      ok: false,
      operation,
      inputExpr: expr,
      symbolicText: '',
      symbolicLatex: '',
      numericApprox: null,
      limitationNote:
        'This expression contains notation or symbolic forms outside the supported Nerdamer / math.js parser subset.',
      error:
        err instanceof Error
          ? err.message
          : 'Mathematical operation failed on this expression.',
      steps: [],
    };
  }
}
