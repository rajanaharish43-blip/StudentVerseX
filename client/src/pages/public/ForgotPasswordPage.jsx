import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import SupabaseNotice from '../../components/common/SupabaseNotice';
import { useAuth } from '../../contexts/AuthContext';
import { formatAuthError } from '../../utils/authErrors';
import { validateEmail } from '../../utils/validation';

export default function ForgotPasswordPage() {
  const { requestPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const emailCheck = validateEmail(email);
  const showEmailError = emailTouched && email.length > 0 && !emailCheck.valid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setEmailTouched(true);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error);
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(emailCheck.email);
      setSent(true);
    } catch (err) {
      setErrorMsg(formatAuthError(err, 'Could not send reset email.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-12 sm:py-16">
      <SupabaseNotice />
      <Card padding="p-6 sm:p-8">
        {sent ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Reset link sent
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              If an account exists for <span className="font-semibold">{email}</span>, a password
              reset link has been emailed to you.
            </p>
            <Link to="/login" className="block">
              <Button variant="outline" className="w-full">
                Back to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Reset your password
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Enter your registered email to receive a secure password recovery link.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Email address"
                type="email"
                placeholder="name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                error={showEmailError ? emailCheck.error : undefined}
                hint={!showEmailError ? 'Use a valid format, e.g., name@university.edu' : undefined}
                required
              />
              <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
                <Mail className="h-4 w-4" />
                Send Reset Link
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Remembered your password?{' '}
              <Link to="/login" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
                Back to Sign In
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
