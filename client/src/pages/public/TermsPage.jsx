import Card from '../../components/ui/Card';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card padding="p-6 sm:p-10" className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            Legal
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Last updated: December 2026
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            1. Acceptable Academic Use
          </h2>
          <p>
            StudentVerse X is designed to help students organize notes, assignments, schedules, and
            collaborative study groups. You agree to upload only materials you have permission to
            store and share respectfully inside public or private study groups.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            2. Account Security
          </h2>
          <p>
            Authentication is managed by Supabase Auth. You are responsible for keeping your login
            credentials secure and maintaining a valid email address for password recovery.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            3. AI Study Assistant Disclaimer
          </h2>
          <p>
            AI-generated study explanations, summaries, flashcards, and practice questions should be
            verified against your official course syllabus and textbooks.
          </p>
        </section>
      </Card>
    </div>
  );
}
