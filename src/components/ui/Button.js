import React from 'react';
import { cn } from './utils';

const VARIANTS = {
  default: 'bg-prune-900 text-white hover:bg-prune-700',
  light: 'bg-white text-prune-900 hover:bg-prune-100',
  secondary: 'bg-prune-100 text-prune-900 hover:bg-prune-200',
  ghost: 'text-prune-900 underline-offset-4 hover:underline',
};

export const buttonClass = (variant = 'default', className) => cn(
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6',
  'text-base font-semibold transition active:scale-[0.97]',
  'disabled:cursor-not-allowed disabled:opacity-40',
  VARIANTS[variant],
  className
);

export const Button = React.forwardRef(({ className, variant, children, ...props }, ref) => (
  <button ref={ref} className={buttonClass(variant, className)} {...props}>
    {children}
  </button>
));

Button.displayName = 'Button';
