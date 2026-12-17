export default function Card({
  children,
  className = '',
  glass = false,
  interactive = false,
  padding = 'p-5',
  ...props
}) {
  return (
    <div
      className={`rounded-2xl border border-[#d9eaeb] dark:border-slate-800/90 ${
        glass ? 'svx-glass' : 'bg-white dark:bg-slate-900/90'
      } shadow-xs transition-all duration-200 ease-out hover:border-sky-400/50 hover:shadow-md dark:hover:border-blue-500/35 ${
        interactive ? 'cursor-pointer hover:-translate-y-1 active:translate-y-0 active:scale-[0.995]' : ''
      } ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
