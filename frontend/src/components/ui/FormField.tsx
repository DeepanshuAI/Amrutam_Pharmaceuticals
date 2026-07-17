import React from 'react';

interface FormFieldProps {
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
  id?: string | undefined;
  required?: boolean | undefined;
  className?: string | undefined;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  children,
  id,
  required = false,
  className = '',
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <div>{children}</div>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
};
