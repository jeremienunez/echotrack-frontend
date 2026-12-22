import React from 'react';
import { cn } from './utils';
import { useEscapeKey } from '../../utils/useEscapeKey';

export const Dialog = ({ children, open, onClose, labelledBy, className }) => {
  useEscapeKey(open, onClose);

  if (!open) return null;
  
  return (
    <div className="fixed inset-0 z-[1100]">
      <div className="fixed inset-0 bg-gray-950/50" role="presentation" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <div
          className={cn("relative w-full rounded-2xl bg-white p-5 shadow-xl sm:p-6", className ?? "max-w-md")}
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
  <div className={cn("mt-6 flex justify-end gap-3", className)}>
    {children}
  </div>
);
export const DialogContent = ({ children, className }) => (
  <div className={cn("mt-4", className)}>
    {children}
  </div>
);

export const DialogHeader = ({ children, className }) => (
  <div className={cn("mb-4", className)}>
    {children}
  </div>
);

export const DialogTitle = ({ children, className, id }) => (
  <h3 id={id} className={cn("text-xl font-bold tracking-tight text-gray-900", className)}>
    {children}
  </h3>
);

export const DialogDescription = ({ children, className }) => (
  <p className={cn("text-sm text-gray-500 mt-2", className)}>
    {children}
  </p>

);