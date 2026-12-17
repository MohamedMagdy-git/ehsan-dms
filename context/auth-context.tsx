'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AuthUser, SystemAuthRole } from '@/types';
import {
  clearStoredLocalSessions,
  DEMO_AUTH_USERS,
  loginWithLocalCredentials,
  persistLocalSession,
  persistRememberedIdentifier,
  readRememberedIdentifier,
  resolveResearcherPreviewAuth,
  restoreLocalAuthUser,
} from '@/lib/auth-local-session';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  clearCachedProfileSnapshot,
  fetchUserProfileFromSupabase,
  isLikelyNetworkError,
  readCachedProfileSnapshot,
  signInWithSupabase,
  signOutFromSupabase,
  writeCachedProfileSnapshot,
} from '@/lib/supabase/auth-service';

export { DEMO_AUTH_USERS };

export interface LoginCredentialsPayload {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginResult {
  success: boolean;
  role?: SystemAuthRole;
  error?: string;
}

export interface AuthContextValue {
  user: AuthUser;
  role: SystemAuthRole;
  isAuthenticated: boolean;
  rememberedIdentifier: string;
  isLoading: boolean;
  isAuthReady: boolean;
  isDemoMode: boolean;
  demoUsers: Record<SystemAuthRole, AuthUser>;
  switchDemoUser: (nextRole: SystemAuthRole) => void;
  loginWithCredentials: (payload: LoginCredentialsPayload) => Promise<LoginResult>;
  // TEMP_DEV_PREVIEW_ACTION
  loginAsResearcherPreview: (researcherId: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured();
  const isDemoMode = !supabaseEnabled;

  const [activeUser, setActiveUser] = useState<AuthUser>(DEMO_AUTH_USERS.admin);
  const [role, setRole] = useState<SystemAuthRole>('admin');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [rememberedIdentifier, setRememberedIdentifier] = useState<string>('');
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const signingInRef = useRef<boolean>(false);

  const resetToLoggedOut = useCallback(() => {
    setIsAuthenticated(false);
    setRole('admin');
    setActiveUser(DEMO_AUTH_USERS.admin);
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setRememberedIdentifier(readRememberedIdentifier());

    // Mode A: Supabase Auth + offline cached snapshot for field researchers
    if (supabaseEnabled) {
      let cancelled = false;
      const cached = readCachedProfileSnapshot();

      if (cached) {
        setRole(cached.user.role);
        setActiveUser(cached.user);
        setIsAuthenticated(true);
        setIsAuthReady(true);
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setIsAuthReady(true);
        return;
      }

      const syncProfileSilently = async (userId: string, rememberMeHint: boolean) => {
        const result = await fetchUserProfileFromSupabase(userId);
        if (cancelled) return;

        if (result.status === 'ok') {
          setRole(result.user.role);
          setActiveUser(result.user);
          setIsAuthenticated(true);
          writeCachedProfileSnapshot(result.user, rememberMeHint);
        } else if (result.status === 'inactive' || result.status === 'missing') {
          await signOutFromSupabase();
          if (!cancelled) resetToLoggedOut();
        }
        // On network_error: keep cached offline session running quietly
      };

      const verifySession = async () => {
        try {
          const { data, error } = await supabase.auth.getSession();
          if (cancelled) return;

          if (error) {
            if (!isLikelyNetworkError(error) && !cached) {
              resetToLoggedOut();
            }
            return;
          }

          const sessionUserId = data.session?.user?.id;
          const online = typeof navigator === 'undefined' ? true : navigator.onLine;

          if (sessionUserId) {
            if (online) {
              await syncProfileSilently(sessionUserId, cached?.rememberMe ?? true);
            }
            return;
          }

          // Only invalidate cached session when browser is confirmed online
          if (online) {
            clearCachedProfileSnapshot();
            resetToLoggedOut();
          }
        } catch {
          // Keep cached offline snapshot intact on network failure
        } finally {
          if (!cancelled) setIsAuthReady(true);
        }
      };

      void verifySession();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (cancelled) return;

        if (event === 'SIGNED_OUT') {
          clearCachedProfileSnapshot();
          resetToLoggedOut();
          return;
        }

        if (
          (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') &&
          session?.user?.id &&
          !signingInRef.current
        ) {
          const online = typeof navigator === 'undefined' ? true : navigator.onLine;
          if (online) {
            const snapshot = readCachedProfileSnapshot();
            void syncProfileSilently(session.user.id, snapshot?.rememberMe ?? true);
          }
        }
      });

      return () => {
        cancelled = true;
        subscription.unsubscribe();
      };
    }

    // Mode B: Local preview fallback when Supabase env vars are absent
    try {
      const restored = restoreLocalAuthUser();
      if (restored) {
        setRole(restored.role);
        setActiveUser(restored.user);
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    } catch (err) {
      console.warn('Failed to restore auth session:', err);
    } finally {
      setIsAuthReady(true);
    }
  }, [supabaseEnabled, resetToLoggedOut]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const switchDemoUser = useCallback(
    (nextRole: SystemAuthRole) => {
      if (!isDemoMode) return;
      const nextUser = DEMO_AUTH_USERS[nextRole];
      setRole(nextRole);
      setActiveUser(nextUser);
      persistLocalSession(
        {
          version: 2,
          role: nextRole,
          researcherId: nextUser.researcherId,
          identifier: nextUser.phone || nextUser.email,
          signedInAt: new Date().toISOString(),
        },
        true
      );
    },
    [isDemoMode]
  );

  const loginWithCredentials = useCallback(
    async ({ identifier, password, rememberMe }: LoginCredentialsPayload): Promise<LoginResult> => {
      if (supabaseEnabled) {
        signingInRef.current = true;
        try {
          const result = await signInWithSupabase({ identifier, password, rememberMe });
          if (!result.success || !result.user) {
            return { success: false, error: result.error };
          }
          const normalizedEmail = identifier.trim().toLowerCase();
          persistRememberedIdentifier(normalizedEmail, rememberMe);
          setRememberedIdentifier(rememberMe ? normalizedEmail : '');
          setRole(result.user.role);
          setActiveUser(result.user);
          setIsAuthenticated(true);
          return { success: true, role: result.user.role };
        } finally {
          signingInRef.current = false;
        }
      }

      const localResult = await loginWithLocalCredentials({ identifier, password, rememberMe });
      if (!localResult.success || !localResult.user || !localResult.role) {
        return { success: false, error: localResult.error };
      }
      setRememberedIdentifier(rememberMe ? identifier.trim() : '');
      setRole(localResult.role);
      setActiveUser(localResult.user);
      setIsAuthenticated(true);
      return { success: true, role: localResult.role };
    },
    [supabaseEnabled]
  );

  // TEMP_DEV_PREVIEW_ACTION
  const loginAsResearcherPreview = useCallback(
    (researcherId: string): boolean => {
      if (!isDemoMode || !isAuthenticated || role !== 'admin') return false;
      const authUser = resolveResearcherPreviewAuth(researcherId);
      if (!authUser) return false;
      setRole('researcher');
      setActiveUser(authUser);
      setIsAuthenticated(true);
      return true;
    },
    [isDemoMode, isAuthenticated, role]
  );

  const logout = useCallback(() => {
    clearStoredLocalSessions();
    clearCachedProfileSnapshot();
    resetToLoggedOut();
    if (supabaseEnabled) {
      void signOutFromSupabase();
    }
  }, [supabaseEnabled, resetToLoggedOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: activeUser,
      role,
      isAuthenticated,
      rememberedIdentifier,
      isLoading: !isAuthReady,
      isAuthReady,
      isDemoMode,
      demoUsers: DEMO_AUTH_USERS,
      switchDemoUser,
      loginWithCredentials,
      // TEMP_DEV_PREVIEW_ACTION
      loginAsResearcherPreview,
      logout,
    }),
    [
      activeUser,
      role,
      isAuthenticated,
      rememberedIdentifier,
      isAuthReady,
      isDemoMode,
      switchDemoUser,
      loginWithCredentials,
      loginAsResearcherPreview,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
