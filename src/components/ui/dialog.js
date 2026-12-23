import React from 'react';
import { cn } from './utils';
import { useEscapeKey } from '../../utils/useEscapeKey';

export const Dialog = ({ children, open, onClose, labelledBy, className }) => {
  useEscapeKey(open, onClose);

  if (!open) return null;
  
  return (
    <div className="fixed inset-0 z-[1100]">
      <div className="fixed inset-0 bg-black bg-opacity-50" role="presentation" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <div
          className={cn("bg-white rounded-lg w-full p-6 relative", className ?? "max-w-md")}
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
  <div className={cn("mt-4 flex justify-end", className)}>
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
  <h3 id={id} className={cn("text-lg font-medium text-gray-900", className)}>
    {children}
  </h3>
);

export const DialogDescription = ({ children, className }) => (
  <p className={cn("text-sm text-gray-500 mt-2", className)}>
    {children}
  </p>

);