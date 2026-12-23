import React from 'react';
import { cn } from './utils';

export const fieldClass = cn(
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base sm:text-sm',
  'placeholder:text-gray-400',
  'focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200'
);

export const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input className={cn(fieldClass, className)} ref={ref} {...props} />
));

Input.displayName = 'Input';
