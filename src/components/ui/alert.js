import React from 'react';
import { cn } from './utils';

export const Alert = ({ children, className, variant = 'default' }) => {
  const variants = {
    default: 'bg-prune-50',
    destructive: 'bg-white text-prune-900',
  };

  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn('flex items-center gap-3 rounded-3xl p-5', variants[variant], className)}
    >
      {children}
    </div>
  );
};

export const AlertDescription = ({ children, className }) => (
  <div className={cn('min-w-0 flex-1', className)}>{children}</div>
);
