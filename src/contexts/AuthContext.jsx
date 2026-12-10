import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState(null);
  const [profileError, setProfileError] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  // Deduplicate concurrent fetchProfile calls for the same userId (signIn + onAuthStateChange race)
  const inFlightRef = useRef(new Map());
  const profileRef = useRef(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  /* ── Fetch profile + role-specific sub-profile ──────── */
  const fetchProfile = useCallback((userId) => {
    if (!userId || !isSupabaseConfigured) return Promise.resolve(null);
    const existing = inFlightRef.current.get(userId);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('auth_user_id', userId)
          .single();

        if (error || !profileData) {
          console.error('Error fetching profile:', error?.message);
          return null;
        }

        let doctor_profile = null;
        let patient_profile = null;
        let organization = null;

        if (profileData.role === 'doctor') {
          const { data: docData } = await supabase
            .from('doctor_profiles')
            .select('*')
            .eq('profile_id', profileData.id)
            .maybeSingle();
          doctor_profile = docData || null;
        } else if (profileData.role === 'patient') {
          const { data: patData } = await supabase
            .from('patient_profiles')
            .select('*')
            .eq('profile_id', profileData.id)
            .maybeSingle();
          patient_profile = patData || null;
        } else if (profileData.role === 'hospital' || profileData.role === 'diagnostics') {
          const { data: orgData } = await supabase
            .from('organizations')
            .select('*')
            .eq('profile_id', profileData.id)
            .maybeSingle();
          organization = orgData || null;
        }

        return { ...profileData, doctor_profile, patient_profile, organization };
      } catch (err) {
        console.error('Profile fetch failed:', err);
        return null;
      } finally {
        inFlightRef.current.delete(userId);
      }
    })();

    inFlightRef.current.set(userId, promise);
    return promise;
  }, []);

  /* ── Initialize auth state ─────────────────────────── */
  useEffect(() => {
    if (!isSupabaseConfigured) {
      return undefined;
    }

    let mounted = true;
    let initialResolved = false;

    async function handleSession(session, { preserveOnFailure = false } = {}) {
      if (!mounted) return;
      if (session?.user) {
        setUser(session.user);
        const p = await fetchProfile(session.user.id);
        if (!mounted) return;
        if (p) {
          setProfile(p);
          setRole(p.role);
          setProfileError(null);
        } else if (!preserveOnFailure || !profileRef.current) {
          setProfile(null);
          setRole(null);
          setProfileError('Unable to load your account profile. Please retry or sign out.');
        }
        setLoading(false);
      } else {
        setUser(null);
        setProfile(null);
        setRole(null);
        setProfileError(null);
        setLoading(false);
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!initialResolved && mounted) {
        initialResolved = true;
        handleSession(session);
      }
    }).catch((err) => {
      console.error('Auth getSession error:', err);
      if (mounted) setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        if (event === 'SIGNED_OUT') {
          setUser(null);
          setProfile(null);
          setRole(null);
          setProfileError(null);
          setLoading(false);
          return;
        }

        if (event === 'TOKEN_REFRESHED') {
          initialResolved = true;
          await handleSession(session, { preserveOnFailure: true });
          return;
        }

        if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'PASSWORD_RECOVERY') {
          initialResolved = true;
          await handleSession(session);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  /* ── Sign In ───────────────────────────────────────── */
  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    const p = await fetchProfile(data.user.id);
    if (p) {
      setProfile(p);
      setRole(p.role);
      setProfileError(null);
    } else {
      setProfileError('Your authentication succeeded, but your profile could not be loaded.');
    }

    return { ...data, role: p?.role || null };
  }, [fetchProfile]);

  /* ── Google OAuth Sign In ───────────────────────────── */
  const signInWithGoogle = useCallback(async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) throw error;
    return data;
  }, []);

  /* ── Sign Up ───────────────────────────────────────── */
  const signUp = useCallback(async (email, password, metadata = {}) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) throw error;

    if (data.session && data.user) {
      const p = await fetchProfile(data.user.id);
      if (p) {
        setProfile(p);
        setRole(p.role);
        setProfileError(null);
      }
    }

    return data;
  }, [fetchProfile]);

  /* ── Sign Out ──────────────────────────────────────── */
  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
    setRole(null);
    setProfileError(null);
  }, []);

  /* ── Reset Password ────────────────────────────────── */
  const resetPassword = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  /* ── Update Password ───────────────────────────────── */
  const updatePassword = useCallback(async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }, []);

  /* ── Resend Confirmation Email ─────────────────────── */
  const resendConfirmation = useCallback(async (email) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) throw error;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      const p = await fetchProfile(user.id);
      if (p) {
        setProfile(p);
        setRole(p.role);
        setProfileError(null);
      }
      return p;
    }
    return null;
  }, [user, fetchProfile]);

  const value = useMemo(() => ({
    user,
    profile,
    role,
    profileError,
    loading,
    signIn,
    signInWithGoogle,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    resendConfirmation,
    refreshProfile,
  }), [
    user,
    profile,
    role,
    profileError,
    loading,
    signIn,
    signInWithGoogle,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    resendConfirmation,
    refreshProfile,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
