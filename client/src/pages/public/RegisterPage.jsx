import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, UserPlus } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import SupabaseNotice from '../../components/common/SupabaseNotice';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatAuthError } from '../../utils/authErrors';
import { validateEmail } from '../../utils/validation';

export default function RegisterPage() {
  const { signUp, isConfigured } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);

  const emailCheck = validateEmail(email);
  const showEmailError = emailTouched && email.length > 0 && !emailCheck.valid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setEmailTouched(true);

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error);
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await signUp({
        email: emailCheck.email,
        password,
        fullName: fullName.trim(),
      });

      if (data?.session) {
        toast.info(`Account created! Enter the verification code sent to ${emailCheck.email}.`);
        navigate('/login', { replace: true });
      } else {
        setVerificationSent(true);
        toast.info('Check your inbox to verify your email address.');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-12 sm:py-16">
      <SupabaseNotice />
      <Card padding="p-6 sm:p-8">
        {verificationSent ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Verify your email
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              We sent a confirmation link to <span className="font-semibold">{email}</span>. Open
              the link in your inbox, then sign in to access your dashboard.
            </p>
            <Link to="/login" className="block">
              <Button className="w-full">Go to Sign In</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Create your account
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Start organizing your courses, tasks, and study sessions.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Full name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <div>
                <Input
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  placeholder="name@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setEmailTouched(true)}
                  error={showEmailError ? emailCheck.error : undefined}
                  hint={!showEmailError ? 'Use a valid format, e.g., name@university.edu' : undefined}
                  required
                />
                {email.length > 0 && emailCheck.valid && (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Valid email format
                  </p>
                )}
              </div>
              <Input
                label="Password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Input
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
                <UserPlus className="h-4 w-4" />
                Create Account
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
                Sign in
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
