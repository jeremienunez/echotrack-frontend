import React from 'react';
import { cn } from './utils';

const VARIANTS = {
  default: 'bg-brand-700 text-white hover:bg-brand-800',
  secondary: 'border border-gray-300 bg-white text-gray-900 hover:bg-gray-50',
  ghost: 'text-brand-700 hover:bg-brand-50',
};

export const buttonClass = (variant = 'default', className) => cn(
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5',
  'text-sm font-semibold transition-colors',
  'disabled:cursor-not-allowed disabled:opacity-50',
  VARIANTS[variant],
  className
);

export const Button = React.forwardRef(({ className, variant, children, ...props }, ref) => (
  <button ref={ref} className={buttonClass(variant, className)} {...props}>
    {children}
  </button>
));

Button.displayName = 'Button';
