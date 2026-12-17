import { useEffect, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const INTRO_SESSION_KEY = 'svx-intro-seen';

export default function IntroSplash() {
  const { resolvedTheme } = useTheme();
  const [visible, setVisible] = useState(() => {
    try {
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [exiting, setExiting] = useState(false);

  const dismiss = () => {
    setExiting(true);
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage failures
    }
    setTimeout(() => setVisible(false), 420);
  };

  useEffect(() => {
    if (!visible) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const fadeTimer = setTimeout(dismiss, prefersReduced ? 300 : 1650);
    return () => clearTimeout(fadeTimer);
  }, [visible]);

  if (!visible) return null;

  const isDark = resolvedTheme === 'dark';

  return (
    <div
      role="status"
      aria-label="Loading StudentVerse X"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 transition-all duration-400 ${
        exiting ? 'pointer-events-none opacity-0 scale-[1.02]' : 'opacity-100 scale-100'
      } ${isDark ? 'bg-[#090d16] text-slate-100' : 'bg-[#f4f9f9] text-slate-900'}`}
    >
      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-72 w-72 rounded-full blur-3xl ${
          isDark ? 'bg-blue-600/20' : 'bg-sky-400/25'
        }`}
      />

      <div className="relative flex flex-col items-center text-center">
        {/* Animated Logo Mark */}
        <div className="svx-intro-badge relative mb-6">
          <div
            className={`absolute -inset-2 rounded-3xl opacity-45 blur-xl ${
              isDark
                ? 'bg-gradient-to-br from-blue-500 to-violet-600'
                : 'bg-gradient-to-br from-sky-500 to-emerald-400'
            }`}
          />
          <svg
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="relative h-20 w-20 shadow-xl rounded-2xl"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="svx-intro-grad"
                x1="6"
                y1="6"
                x2="58"
                y2="58"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={isDark ? '#3B82F6' : '#0284C7'} />
                <stop offset="100%" stopColor={isDark ? '#7C3AED' : '#10B981'} />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="url(#svx-intro-grad)" />
            <path
              d="M19 20L32 14L45 20V32C45 40.5 39.2 46.8 32 50C24.8 46.8 19 40.5 19 32V20Z"
              fill="white"
              stroke="white"
              strokeWidth="2.5"
              strokeLinejoin="round"
              className="svx-intro-shield"
            />
            <path
              d="M25 26L39 38"
              stroke="white"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="svx-intro-x1"
            />
            <path
              d="M39 26L25 38"
              stroke="white"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="svx-intro-x2"
            />
          </svg>
        </div>

        {/* Wordmark */}
        <h2 className="svx-intro-title font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          StudentVerse{' '}
          <span
            className={`bg-gradient-to-r bg-clip-text text-transparent ${
              isDark ? 'from-blue-400 to-violet-400' : 'from-sky-600 to-emerald-500'
            }`}
          >
            X
          </span>
        </h2>

        <p className="svx-intro-tagline mt-2 text-xs font-medium tracking-wide text-slate-500 sm:text-sm dark:text-slate-400">
          Everything a student needs, in one place.
        </p>

        {/* Progress shimmer */}
        <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`svx-intro-bar h-full w-full rounded-full bg-gradient-to-r ${
              isDark ? 'from-blue-500 to-violet-500' : 'from-sky-600 to-emerald-500'
            }`}
          />
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="mt-6 text-xs font-medium text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200"
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}
