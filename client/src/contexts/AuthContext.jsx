import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);
const VERIFIED_KEY_PREFIX = 'svx-email-2fa:';

function getSessionVerified(userId) {
  if (!userId) return false;
  try {
    return sessionStorage.getItem(`${VERIFIED_KEY_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

function markSessionVerified(userId) {
  if (!userId) return;
  try {
    sessionStorage.setItem(`${VERIFIED_KEY_PREFIX}${userId}`, '1');
  } catch {
    // Ignore storage failures
  }
}

function clearAllSessionVerified() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(VERIFIED_KEY_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Ignore storage failures
  }
}

export function AuthProvider({ children }) {
  const { setTheme } = useTheme();
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState(null);
  const [isEmailCodeVerified, setIsEmailCodeVerified] = useState(false);
  const [loading, setLoading] = useState(() => Boolean(isSupabaseConfigured && supabase));

  const loadUserRecords = useCallback(
    async (authUser) => {
      if (!supabase || !authUser) {
        setProfile(null);
        setSettings(null);
        return;
      }

      const [{ data: profileData }, { data: settingsData }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
        supabase.from('user_settings').select('*').eq('user_id', authUser.id).maybeSingle(),
      ]);

      let resolvedProfile = profileData;
      if (!resolvedProfile) {
        const fallbackName =
          authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Student';
        const { data: created } = await supabase
          .from('profiles')
          .upsert({ id: authUser.id, email: authUser.email || '', full_name: fallbackName })
          .select()
          .maybeSingle();
        resolvedProfile = created;
      }

      const localTheme = localStorage.getItem('svx-theme');
      const preferredLocalTheme =
        localTheme === 'light' || localTheme === 'dark' || localTheme === 'system'
          ? localTheme
          : 'light';

      let resolvedSettings = settingsData;
      if (!resolvedSettings) {
        const { data: createdSettings } = await supabase
          .from('user_settings')
          .upsert({ user_id: authUser.id, theme: preferredLocalTheme })
          .select()
          .maybeSingle();
        resolvedSettings = createdSettings;
      } else if (
        resolvedSettings.created_at &&
        resolvedSettings.updated_at &&
        resolvedSettings.created_at === resolvedSettings.updated_at &&
        resolvedSettings.theme !== preferredLocalTheme
      ) {
        // Row was auto-provisioned with a default theme and never customized by the user;
        // preserve the active browser theme and sync it to Supabase.
        const { data: syncedSettings } = await supabase
          .from('user_settings')
          .update({ theme: preferredLocalTheme })
          .eq('user_id', authUser.id)
          .select()
          .maybeSingle();
        if (syncedSettings) resolvedSettings = syncedSettings;
      }

      setProfile(resolvedProfile || null);
      setSettings(resolvedSettings || null);

      if (resolvedSettings?.theme) {
        setTheme(resolvedSettings.theme);
      }
    },
    [setTheme]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const currentSession = data?.session || null;
      const authUser = currentSession?.user || null;
      setSession(currentSession);
      setUser(authUser);
      setIsEmailCodeVerified(getSessionVerified(authUser?.id));
      if (authUser) {
        await loadUserRecords(authUser);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      const authUser = nextSession?.user || null;
      setSession(nextSession || null);
      setUser(authUser);

      if (event === 'SIGNED_OUT' || !authUser) {
        clearAllSessionVerified();
        setIsEmailCodeVerified(false);
        setProfile(null);
        setSettings(null);
      } else {
        setIsEmailCodeVerified(getSessionVerified(authUser.id));
        await loadUserRecords(authUser);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadUserRecords]);

  const sendLoginVerificationCode = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
  };

  const verifyLoginCode = async ({ email, code }) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: code.trim(),
      type: 'email',
    });
    if (error) throw error;
    const verifiedUserId = data?.user?.id || user?.id;
    markSessionVerified(verifiedUserId);
    setIsEmailCodeVerified(true);
    return data;
  };

  const signUp = async ({ email, password, fullName }) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) throw error;

    // If auto-signed in (Confirm Email off), require email OTP code before accessing /app
    if (data?.session && data?.user) {
      clearAllSessionVerified();
      setIsEmailCodeVerified(false);
      await sendLoginVerificationCode(email);
    }

    return data;
  };

  const signIn = async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    // Require fresh 2nd-factor email verification code after password sign-in
    clearAllSessionVerified();
    setIsEmailCodeVerified(false);
    await sendLoginVerificationCode(email);
    return data;
  };

  const signOut = async () => {
    clearAllSessionVerified();
    setIsEmailCodeVerified(false);
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const requestPasswordReset = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return data;
  };

  const refreshProfile = async () => {
    if (user) await loadUserRecords(user);
  };

  const saveThemePreference = async (nextTheme) => {
    setTheme(nextTheme);
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('user_settings')
      .upsert({ user_id: user.id, theme: nextTheme })
      .select()
      .maybeSingle();
    if (data) setSettings(data);
  };

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        session,
        user,
        profile,
        settings,
        setSettings,
        isEmailCodeVerified,
        loading,
        signUp,
        signIn,
        signOut,
        sendLoginVerificationCode,
        verifyLoginCode,
        requestPasswordReset,
        updatePassword,
        refreshProfile,
        saveThemePreference,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useOptionalAuth() {
  return useContext(AuthContext);
}
