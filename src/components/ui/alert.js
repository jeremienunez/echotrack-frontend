import React from 'react';
import { cn } from './utils';

export const Alert = ({ children, className, variant = 'default' }) => {
  const variants = {
    default: 'bg-gray-50 border-gray-200 text-gray-800',
    destructive: 'bg-red-50 border-red-200 text-red-700',
  };

  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn('flex items-center gap-3 rounded-lg border p-4', variants[variant], className)}
    >
      {children}
    </div>
  );
};

export const AlertDescription = ({ children, className }) => (
  <div className={cn('text-sm', className)}>{children}</div>
);
