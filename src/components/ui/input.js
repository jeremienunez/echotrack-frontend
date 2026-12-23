import React from 'react';
import { cn } from './utils';

export const fieldClass = cn(
  'min-h-12 w-full rounded-xl border-2 border-prune-200 bg-white px-3 py-2 text-base text-prune-900',
  'placeholder:text-prune-400',
  'focus:border-prune-900 focus:outline-none focus:ring-4 focus:ring-citron-400'
);

export const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input className={cn(fieldClass, className)} ref={ref} {...props} />
));

Input.displayName = 'Input';
