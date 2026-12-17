import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setTheme } = useTheme();
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState(null);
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
      setSession(currentSession);
      setUser(currentSession?.user || null);
      if (currentSession?.user) {
        await loadUserRecords(currentSession.user);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession || null);
      setUser(nextSession?.user || null);
      if (nextSession?.user) {
        await loadUserRecords(nextSession.user);
      } else {
        setProfile(null);
        setSettings(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadUserRecords]);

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
    return data;
  };

  const signIn = async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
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
        loading,
        signUp,
        signIn,
        signOut,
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
