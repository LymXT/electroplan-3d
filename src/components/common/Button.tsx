import { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const variantClasses = {
    primary:
      'bg-amber-500 text-slate-950 hover:bg-amber-400 font-semibold shadow-sm shadow-amber-500/20',
    secondary:
      'bg-slate-900 text-slate-200 ring-1 ring-slate-700/80 hover:bg-slate-800 hover:text-white',
    danger:
      'bg-red-500/15 text-red-300 ring-1 ring-red-500/40 hover:bg-red-500/25 hover:text-red-200',
    ghost: 'text-slate-300 hover:bg-slate-800 hover:text-white',
  }[variant];

  const sizeClasses = {
    sm: 'px-2.5 py-1 text-xs rounded-lg',
    md: 'px-3.5 py-1.5 text-sm rounded-lg',
  }[size];

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 transition disabled:cursor-not-allowed disabled:opacity-45 ${variantClasses} ${sizeClasses} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
