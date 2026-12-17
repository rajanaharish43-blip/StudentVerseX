import { Atom, BookOpen, Calendar, Compass, GraduationCap, Sparkles } from 'lucide-react';

export default function BackgroundBackdrop({ variant = 'public' }) {
  const isPublic = variant === 'public';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Subtle academic notebook dot-grid */}
      <div className="svx-dot-grid absolute inset-0 opacity-60 dark:opacity-35" />

      {/* Top-right ambient sky/blue radial wash */}
      <div
        className={`absolute -top-32 right-[-6rem] rounded-full blur-3xl ${
          isPublic ? 'h-[28rem] w-[28rem]' : 'h-[22rem] w-[22rem]'
        } bg-sky-400/15 dark:bg-blue-600/15`}
      />

      {/* Bottom-left ambient mint/violet radial wash */}
      <div
        className={`absolute -bottom-32 left-[-6rem] rounded-full blur-3xl ${
          isPublic ? 'h-[26rem] w-[26rem]' : 'h-[20rem] w-[20rem]'
        } bg-emerald-400/15 dark:bg-violet-600/15`}
      />

      {/* Subtle floating academic motifs along outer edges */}
      <GraduationCap
        className={`svx-float-slow absolute left-[4%] top-[18%] hidden h-14 w-14 text-sky-700/[0.06] md:block dark:text-blue-300/[0.06] ${
          isPublic ? '' : 'lg:left-[18rem]'
        }`}
      />
      <BookOpen className="svx-float-slow-alt absolute right-[5%] top-[24%] hidden h-12 w-12 text-emerald-700/[0.06] md:block dark:text-violet-300/[0.06]" />
      <Atom
        className={`svx-float-slow-alt absolute bottom-[16%] left-[7%] hidden h-12 w-12 text-emerald-700/[0.05] lg:block dark:text-blue-300/[0.05] ${
          isPublic ? '' : 'lg:left-[19rem]'
        }`}
      />
      <Compass className="svx-float-slow absolute bottom-[14%] right-[7%] hidden h-14 w-14 text-sky-700/[0.05] lg:block dark:text-violet-300/[0.05]" />

      {isPublic && (
        <>
          <Calendar className="svx-float-slow absolute left-[12%] top-[56%] hidden h-10 w-10 text-sky-700/[0.045] xl:block dark:text-blue-300/[0.045]" />
          <Sparkles className="svx-float-slow-alt absolute right-[12%] top-[58%] hidden h-10 w-10 text-emerald-700/[0.05] xl:block dark:text-violet-300/[0.05]" />
        </>
      )}
    </div>
  );
}
