import React, { useEffect, useRef } from 'react';
import { cn } from './utils';
import { useEscapeKey } from '../../utils/useEscapeKey';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), iframe';

// Garde le focus dans la fenêtre ouverte, puis le rend à l'élément qui l'avait ouverte.
const useFocusInside = (open, panelRef) => {
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const panel = panelRef.current;
    panel.focus();

    const keepInside = (event) => {
      if (event.key !== 'Tab') return;
      const items = [...panel.querySelectorAll(FOCUSABLE)];
      const [first, last] = [items[0], items.at(-1)];
      const isLeaving = event.shiftKey
        ? document.activeElement === first || document.activeElement === panel
        : document.activeElement === last;
      if (!isLeaving) return;
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    };
    panel.addEventListener('keydown', keepInside);
    document.body.style.overflow = 'hidden';
    return () => {
      panel.removeEventListener('keydown', keepInside);
      document.body.style.overflow = '';
      opener?.focus?.();
    };
  }, [open, panelRef]);
};

// Sur téléphone, la fenêtre est posée en bas de l'écran, à portée du pouce.
export const Dialog = ({ children, open, onClose, labelledBy, className }) => {
  const panelRef = useRef(null);
  useEscapeKey(open, onClose);
  useFocusInside(open, panelRef);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1100]">
      <div className="fixed inset-0 bg-prune-950/50" role="presentation" onClick={onClose} />
      <div className="pointer-events-none fixed inset-0 flex items-end justify-center sm:items-center sm:p-4">
        <div
          ref={panelRef}
          tabIndex={-1}
          className={cn(
            'arrive pointer-events-auto relative w-full max-h-[94vh] overflow-y-auto rounded-t-[2rem] bg-white p-6 focus:outline-none sm:rounded-[2rem] sm:p-10',
            className ?? 'max-w-md'
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export const DialogFooter = ({ children, className }) => (
  <div className={cn('mt-6 flex justify-end gap-3', className)}>
    {children}
  </div>
);

export const DialogContent = ({ children, className }) => (
  <div className={className}>
    {children}
  </div>
);

export const DialogHeader = ({ children, className }) => (
  <div className={cn('mb-5', className)}>
    {children}
  </div>
);

export const DialogTitle = ({ children, className, id }) => (
  <h3 id={id} className={cn('titre text-2xl', className)}>
    {children}
  </h3>
);

export const DialogDescription = ({ children, className }) => (
  <p className={cn('mt-2 text-prune-500', className)}>
    {children}
  </p>
);
