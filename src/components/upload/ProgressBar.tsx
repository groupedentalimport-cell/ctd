import React from 'react';

interface ProgressBarProps {
  value: number; // 0-100
  size?: 'sm' | 'md';
  color?: 'teal' | 'navy' | 'amber' | 'red';
  showLabel?: boolean;
}

const colorStyles: Record<string, string> = {
  teal: 'bg-teal-500',
  navy: 'bg-navy-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
};

const sizeStyles: Record<string, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
};

export function ProgressBar({
  value,
  size = 'sm',
  color = 'teal',
  showLabel = false,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className="w-full">
      <div
        className={`w-full overflow-hidden rounded-full bg-navy-100 ${sizeStyles[size]}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${colorStyles[color]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <p className="mt-1 text-right text-xs text-navy-500">
          {Math.round(clamped)}%
        </p>
      )}
    </div>
  );
}
