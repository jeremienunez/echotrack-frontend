import React from 'react';
import { cn } from './utils';

export const Alert = ({ children, className, variant = 'default' }) => {
  const variants = {
    default: 'bg-prune-50 border-prune-200 text-prune-800',
    destructive: 'bg-trace-100 border-trace-700 text-prune-900',
  };

  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn('flex items-center gap-3 rounded-2xl border-2 p-4', variants[variant], className)}
    >
      {children}
    </div>
  );
};

export const AlertDescription = ({ children, className }) => (
  <div className={cn('min-w-0 flex-1', className)}>{children}</div>
);
