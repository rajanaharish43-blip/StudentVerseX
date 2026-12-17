import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
      <p className="font-display text-6xl font-extrabold bg-gradient-to-r from-blue-500 to-violet-500 bg-clip-text text-transparent">
        404
      </p>
      <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        The page you requested does not exist or may have moved.
      </p>
      <div className="mt-7 flex gap-3">
        <Link to="/">
          <Button>
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>
        </Link>
        <Link to="/app/dashboard">
          <Button variant="outline">Open Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
