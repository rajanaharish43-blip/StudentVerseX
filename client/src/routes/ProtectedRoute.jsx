import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoadingSpinner } from '../components/ui/LoadingState';

export default function ProtectedRoute({ children }) {
  const { user, isEmailCodeVerified, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#090d16]">
        <LoadingSpinner label="Verifying your session..." />
      </div>
    );
  }

  if (!user || !isEmailCodeVerified) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
