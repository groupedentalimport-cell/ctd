import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function Input({
  label,
  error,
  helperText,
  className = '',
  id,
  ...props
}: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-navy-700"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`
          w-full rounded-lg border bg-white px-3.5 py-2.5
          text-navy-900 placeholder:text-navy-400
          transition-colors duration-200
          focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500
          ${
            error
              ? 'border-red-400 focus:ring-red-500 focus:border-red-500'
              : 'border-navy-200 hover:border-navy-300'
          }
          ${className}
        `}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      {helperText && !error && (
        <p className="mt-1 text-sm text-navy-400">{helperText}</p>
      )}
    </div>
  );
}
