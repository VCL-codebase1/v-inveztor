'use client';

import { usePortalTheme } from '@/lib/portal/theme';
import { cn } from '@/lib/cn';

export function ThemeToggle({ className }: { className?: string }) {
  const { isDark, toggleTheme } = usePortalTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark / light mode"
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 shadow-sm backdrop-blur-md transition-all duration-200',
        isDark
          ? 'border-slate-700 bg-slate-800/85 text-amber-300 hover:border-slate-600'
          : 'border-slate-200 bg-white/90 text-slate-700 hover:border-slate-300 hover:bg-white',
        className,
      )}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        {isDark ? (
          <svg
            className="h-3.5 w-3.5 text-[#4DB69D]"
            fill="currentColor"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
          </svg>
        ) : (
          <svg
            className="h-3.5 w-3.5 text-amber-500"
            fill="currentColor"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </span>
      <span className="pr-0.5 text-xs font-medium select-none">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
