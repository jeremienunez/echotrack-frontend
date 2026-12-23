import React from 'react';
import { cn } from './utils';

const VARIANTS = {
  default: 'bg-prune-900 text-white hover:bg-prune-700',
  accent: 'bg-citron-400 text-prune-900 hover:bg-citron-500',
  secondary: 'border-2 border-prune-900 bg-white text-prune-900 hover:bg-prune-50',
  outline: 'border-2 border-white/40 text-white hover:border-white hover:bg-white/10',
  ghost: 'text-prune-900 underline-offset-4 hover:underline',
};

export const buttonClass = (variant = 'default', className) => cn(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2',
  'text-[15px] font-semibold transition active:scale-[0.97]',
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
