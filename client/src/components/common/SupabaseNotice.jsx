import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function SupabaseNotice() {
  const { isConfigured } = useAuth();
  if (isConfigured) return null;

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <div className="space-y-1">
          <p className="font-semibold">Supabase environment variables are not configured</p>
          <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-200/80">
            Add <code className="rounded bg-amber-500/20 px-1 py-0.5">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-amber-500/20 px-1 py-0.5">VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code className="rounded bg-amber-500/20 px-1 py-0.5">client/.env</code> and run the SQL
            migrations in <code className="rounded bg-amber-500/20 px-1 py-0.5">database/migrations/</code> to
            enable authentication and database persistence.
          </p>
        </div>
      </div>
    </div>
  );
}
