import Card from '../../components/ui/Card';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card padding="p-6 sm:p-10" className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            Legal
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Last updated: December 2026
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            1. Data We Store
          </h2>
          <p>
            StudentVerse X stores only the information you provide to run your academic workspace:
            your authentication email, profile details (name, university, degree, bio), notes,
            uploaded study files, assignments, study sessions, group memberships, notifications, and
            AI chat history.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            2. Ownership & Row Level Security
          </h2>
          <p>
            All personal records are protected with PostgreSQL Row Level Security (RLS) via
            Supabase. Notes, tasks, study sessions, uploaded note documents, notifications, and AI
            conversations are accessible only to your authenticated account. Study group resources
            are visible only to members of that group.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            3. AI Study Assistant Processing
          </h2>
          <p>
            When you submit a prompt to the AI Study Assistant, your request is routed through our
            server-side API so third-party AI provider credentials remain private. Do not submit
            sensitive personal or financial information inside study prompts.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            4. Account & Data Deletion
          </h2>
          <p>
            You can delete your notes, tasks, study sessions, and uploaded documents directly within
            the platform at any time.
          </p>
        </section>
      </Card>
    </div>
  );
}
