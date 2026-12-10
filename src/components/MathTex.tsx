import React, { useMemo } from 'react';
import { renderTexToSvg } from '@/src/math/mathjaxRenderer';

interface MathTexProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export const MathTex: React.FC<MathTexProps> = ({
  tex,
  display = false,
  className = '',
}) => {
  const svgMarkup = useMemo(() => renderTexToSvg(tex, display), [tex, display]);

  return (
    <span
      className={`mathjax-container inline-block align-middle ${className}`}
      aria-label={tex}
      // MathJax SVG output is generated deterministically from static/numeric TeX expressions
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
};
