import { forwardRef, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean | undefined;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', error = false, ...props }, ref) => {
    const errorStyles = error
      ? 'border-red-300 text-red-900 placeholder-red-300 focus:ring-red-500 focus:border-red-500'
      : 'border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-brand-500 focus:border-brand-500';

    return (
      <input
        ref={ref}
        className={`appearance-none block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 sm:text-sm transition duration-150 ease-in-out ${errorStyles} ${className}`}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
