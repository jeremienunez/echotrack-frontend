import React from 'react';
import { cn } from './utils';

export const fieldClass = cn(
  'min-h-14 w-full rounded-2xl border-2 border-transparent bg-prune-50 px-4 text-base text-prune-900 transition-colors',
  'placeholder:text-prune-400',
  'focus:border-prune-900 focus:bg-white focus:outline-none'
);

export const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input className={cn(fieldClass, className)} ref={ref} {...props} />
));

Input.displayName = 'Input';
