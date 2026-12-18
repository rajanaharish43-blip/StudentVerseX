/**
 * Maps raw Supabase Auth errors into clear, actionable student-friendly messages.
 */
export function formatAuthError(err, fallback = 'Authentication failed. Please try again.') {
  const msg = String(err?.message || '');
  const code = String(err?.code || '');
  const lower = msg.toLowerCase();

  if (
    code === 'over_email_send_rate_limit' ||
    lower.includes('rate limit') ||
    err?.status === 429
  ) {
    return (
      'Supabase email rate limit exceeded (default built-in mailers allow ~2 emails per hour). ' +
      'Wait before retrying, or in your Supabase Dashboard go to Authentication → Providers → Email ' +
      'and disable "Confirm email" for local testing (or configure Custom SMTP for production).'
    );
  }

  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address from your inbox before signing in.';
  }

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Double-check your credentials and try again.';
  }

  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }

  if (
    code === 'otp_expired' ||
    lower.includes('token has expired') ||
    lower.includes('invalid otp') ||
    lower.includes('invalid token')
  ) {
    return 'That verification code is invalid or expired. Request a new code and try again.';
  }

  return msg || fallback;
}
