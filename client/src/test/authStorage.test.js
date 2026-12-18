import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllEmailSessionVerified,
  getRememberedEmail,
  getRememberMePreference,
  isEmailSessionVerified,
  markEmailSessionVerified,
  saveRememberMePreference,
  supabaseAuthStorage,
} from '../utils/authStorage';

describe('authStorage Remember Me helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('defaults Remember Me to true and persists remembered email safely', () => {
    expect(getRememberMePreference()).toBe(true);
    saveRememberMePreference(true, '  Student@University.EDU ');
    expect(getRememberedEmail()).toBe('student@university.edu');

    saveRememberMePreference(false);
    expect(getRememberMePreference()).toBe(false);
    expect(getRememberedEmail()).toBe('');
  });

  it('routes Supabase session tokens and 2FA verification to localStorage or sessionStorage', () => {
    saveRememberMePreference(true, 'user@nit.edu.in');
    supabaseAuthStorage.setItem('sb-test-token', 'token-local');
    markEmailSessionVerified('user-1', true);

    expect(localStorage.getItem('sb-test-token')).toBe('token-local');
    expect(sessionStorage.getItem('sb-test-token')).toBeNull();
    expect(isEmailSessionVerified('user-1')).toBe(true);

    // Switching to session-only moves new writes to sessionStorage and clears localStorage copy
    saveRememberMePreference(false);
    supabaseAuthStorage.setItem('sb-test-token', 'token-session');
    markEmailSessionVerified('user-1', false);

    expect(sessionStorage.getItem('sb-test-token')).toBe('token-session');
    expect(localStorage.getItem('sb-test-token')).toBeNull();
    expect(isEmailSessionVerified('user-1')).toBe(true);

    clearAllEmailSessionVerified();
    expect(isEmailSessionVerified('user-1')).toBe(false);
  });
});
