import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="svx-logo-grad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#svx-logo-grad)" />
      <path
        d="M19 20L32 14L45 20V32C45 40.5 39.2 46.8 32 50C24.8 46.8 19 40.5 19 32V20Z"
        fill="white"
        fillOpacity="0.16"
        stroke="white"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M25 26L39 38M39 26L25 38"
        stroke="white"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Logo({ to = '/', size = 'md', showTagline = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <LogoMark className={`${iconSize} shrink-0 transition-transform duration-200 group-hover:scale-105`} />
      <div className="leading-tight">
        <span className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${textSize}`}>
          StudentVerse{' '}
          <span className="bg-gradient-to-r from-sky-600 to-emerald-500 bg-clip-text text-transparent dark:from-blue-500 dark:to-violet-500">
            X
          </span>
        </span>
        {showTagline && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Everything a student needs, in one place.
          </p>
        )}
      </div>
    </Link>
  );
}
