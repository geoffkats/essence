import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { MathfieldElement } from 'mathlive';

let configured = false;
function ensureMathLiveConfigured() {
  if (configured) return;
  configured = true;
  MathfieldElement.fontsDirectory = '/fonts/mathlive';
  MathfieldElement.soundsDirectory = null;
}

export interface MathLiveInputHandle {
  insertLatex: (latex: string) => void;
  focus: () => void;
}

interface MathLiveInputProps {
  value: string;
  onChange: (latex: string) => void;
  placeholder?: string;
}

export const MathLiveInput = forwardRef<MathLiveInputHandle, MathLiveInputProps>(
  ({ value, onChange, placeholder }, ref) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const mfRef = useRef<MathfieldElement | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    useImperativeHandle(ref, () => ({
      insertLatex: (latex: string) => {
        const mf = mfRef.current;
        if (!mf) return;
        mf.executeCommand(['insert', latex]);
        mf.focus();
        onChangeRef.current(mf.getValue('latex'));
      },
      focus: () => {
        mfRef.current?.focus();
      },
    }));

    useEffect(() => {
      ensureMathLiveConfigured();
      const host = hostRef.current;
      if (!host) return;

      const mf = new MathfieldElement();
      mf.value = value;
      if (placeholder) {
        mf.setAttribute('placeholder', placeholder);
      }
      mf.mathVirtualKeyboardPolicy = 'manual';
      mf.style.width = '100%';
      mf.style.minHeight = '54px';
      mf.style.padding = '10px 12px';
      mf.style.fontSize = '17px';
      mf.style.borderRadius = '2px';
      mf.style.backgroundColor = '#080A0E';
      mf.style.color = '#f1f5f9';
      mf.style.border = '1px solid rgba(255, 255, 255, 0.1)';
      mf.style.outline = 'none';
      mf.style.setProperty('--caret-color', '#38bdf8');
      mf.style.setProperty('--selection-background-color', 'rgba(56, 189, 248, 0.25)');
      mf.style.setProperty('--contains-highlight-background-color', 'rgba(56, 189, 248, 0.12)');

      const handleInput = () => {
        onChangeRef.current(mf.getValue('latex'));
      };
      mf.addEventListener('input', handleInput);

      host.innerHTML = '';
      host.appendChild(mf);
      mfRef.current = mf;

      return () => {
        mf.removeEventListener('input', handleInput);
        mf.remove();
        mfRef.current = null;
      };
    }, []);

    useEffect(() => {
      const mf = mfRef.current;
      if (!mf) return;
      if (mf.getValue('latex') !== value) {
        mf.setValue(value, { silenceNotifications: true });
      }
    }, [value]);

    return <div ref={hostRef} className="w-full" />;
  }
);

MathLiveInput.displayName = 'MathLiveInput';
