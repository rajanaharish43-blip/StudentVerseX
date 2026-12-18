import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogIn, MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import SupabaseNotice from '../../components/common/SupabaseNotice';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatAuthError } from '../../utils/authErrors';
import {
  getRememberedEmail,
  getRememberMePreference,
  saveRememberMePreference,
} from '../../utils/authStorage';
import { validateEmail } from '../../utils/validation';

export default function LoginPage() {
  const {
    user,
    isEmailCodeVerified,
    signIn,
    signOut,
    sendLoginVerificationCode,
    verifyLoginCode,
    isConfigured,
  } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/app/dashboard';

  const [rememberMe, setRememberMe] = useState(() => getRememberMePreference());
  const [email, setEmail] = useState(() => getRememberedEmail());
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 2: Email OTP Verification State
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (user && isEmailCodeVerified) {
    return <Navigate to={from} replace />;
  }

  const emailCheck = validateEmail(email);
  const showEmailError = emailTouched && email.length > 0 && !emailCheck.valid;
  const activeEmail = user?.email || emailCheck.email;

  const handleRememberChange = (checked) => {
    setRememberMe(checked);
    saveRememberMePreference(checked, emailCheck.valid ? emailCheck.email : '');
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setEmailTouched(true);

    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error);
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email: emailCheck.email, password, rememberMe });
      setCooldown(30);
      toast.info(`Verification code sent to ${emailCheck.email}.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err, 'Unable to sign in. Please verify your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanedCode = code.replace(/\s+/g, '');
    if (cleanedCode.length < 6) {
      setErrorMsg('Enter the verification code sent to your email.');
      return;
    }

    setVerifying(true);
    try {
      await verifyLoginCode({ email: activeEmail, code: cleanedCode, rememberMe });
      toast.success('Email verified! Welcome to StudentVerse X.');
      navigate(from, { replace: true });
    } catch (err) {
      setErrorMsg(formatAuthError(err, 'Invalid or expired verification code.'));
    } finally {
      setVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (cooldown > 0 || !activeEmail) return;
    setErrorMsg('');
    setResending(true);
    try {
      await sendLoginVerificationCode(activeEmail);
      setCooldown(30);
      toast.success(`A new verification code was sent to ${activeEmail}.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err, 'Could not resend verification code.'));
    } finally {
      setResending(false);
    }
  };

  const handleSwitchAccount = async () => {
    setErrorMsg('');
    setCode('');
    try {
      await signOut();
    } catch {
      // Ignore sign-out errors while resetting login step
    }
  };

  const inVerificationStep = Boolean(user && !isEmailCodeVerified);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-12 sm:py-16">
      <SupabaseNotice />
      <Card padding="p-6 sm:p-8">
        {inVerificationStep ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:bg-blue-500/10 dark:text-blue-400">
                <MailCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Enter Verification Code
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  For added security, enter the code sent to{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {activeEmail}
                  </span>
                  .
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleVerifyCode} className="space-y-4">
                <Input
                label="Email verification code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter 6–8 digit code"
                value={code}
                onChange={(e) => {
                  if (errorMsg) setErrorMsg('');
                  setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 8));
                }}
                hint="Check your inbox and spam folder for the one-time login code."
                required
              />

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => handleRememberChange(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-500"
                />
                <span>Keep me signed in on this device (30 days)</span>
              </label>

              <Button type="submit" className="w-full" loading={verifying} disabled={!isConfigured}>
                <ShieldCheck className="h-4 w-4" />
                Verify & Continue
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
              <button
                type="button"
                onClick={handleResendCode}
                disabled={resending || cooldown > 0}
                className="inline-flex items-center gap-1.5 font-semibold text-sky-600 hover:underline disabled:opacity-50 dark:text-blue-400"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>

              <button
                type="button"
                onClick={handleSwitchAccount}
                className="font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Use another account
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Sign in to StudentVerse X
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Enter your email and password, then verify the code sent to your inbox.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
              <div>
                <Input
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  placeholder="name@university.edu"
                  value={email}
                  onChange={(e) => {
                    if (errorMsg) setErrorMsg('');
                    setEmail(e.target.value);
                  }}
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

              <div>
                <Input
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    if (errorMsg) setErrorMsg('');
                    setPassword(e.target.value);
                  }}
                  required
                />
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => handleRememberChange(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-500"
                    />
                    <span>Remember me</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Forgot password?
                  </Link>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {rememberMe
                    ? 'Keeps you signed in across restarts and remembers your email on this device.'
                    : 'Session ends when you close the browser; nothing is saved on this device.'}
                </p>
              </div>

              <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
                <LogIn className="h-4 w-4" />
                Sign In & Send Code
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
              New to StudentVerse X?{' '}
              <Link
                to="/register"
                className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Create an account
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
