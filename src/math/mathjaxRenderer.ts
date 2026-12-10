import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { BaseConfiguration } from 'mathjax-full/js/input/tex/base/BaseConfiguration.js';
import { AmsConfiguration } from 'mathjax-full/js/input/tex/ams/AmsConfiguration.js';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);

const tex = new TeX({
  packages: [BaseConfiguration.name, AmsConfiguration.name],
});

const svg = new SVG({
  fontCache: 'none',
});

const mathDocument = mathjax.document('', {
  InputJax: tex,
  OutputJax: svg,
});

const renderCache = new Map<string, string>();
const MAX_CACHE = 400;

export function renderTexToSvg(expression: string, display = false): string {
  const key = `${display ? 'D' : 'I'}:${expression}`;
  const cached = renderCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  try {
    const node = mathDocument.convert(expression, { display });
    const html = adaptor.innerHTML(node);
    if (renderCache.size >= MAX_CACHE) {
      const oldestKey = renderCache.keys().next().value;
      if (oldestKey !== undefined) {
        renderCache.delete(oldestKey);
      }
    }
    renderCache.set(key, html);
    return html;
  } catch {
    return `<span class="font-mono text-xs">${expression}</span>`;
  }
}
