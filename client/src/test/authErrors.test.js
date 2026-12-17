import { describe, expect, it } from 'vitest';
import { formatAuthError } from '../utils/authErrors';

describe('formatAuthError', () => {
  it('explains Supabase email rate limit errors clearly', () => {
    const msg = formatAuthError({
      code: 'over_email_send_rate_limit',
      message: 'email rate limit exceeded',
      status: 429,
    });
    expect(msg).toMatch(/Supabase email rate limit exceeded/i);
    expect(msg).toMatch(/Confirm email/i);
  });

  it('formats invalid credentials cleanly', () => {
    const msg = formatAuthError({ message: 'Invalid login credentials' });
    expect(msg).toMatch(/Incorrect email or password/i);
  });
});
