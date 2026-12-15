'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AuthUser, SystemAuthRole } from '@/types';
import { INITIAL_RESEARCHERS } from '@/data/initial-mock-data';
import {
  DEMO_ADMIN_CREDENTIALS,
  findResearcherByIdentifier,
  isAdminIdentifier,
  readLiveResearcherProfiles,
  researcherProfileToAuthUser,
  verifyAdminPassword,
  verifyResearcherPassword,
} from '@/lib/auth-credentials';

const AUTH_SESSION_STORAGE_KEY = 'ehsan_auth_session_v1';
const AUTH_REMEMBER_ID_KEY = 'ehsan_auth_remember_id_v1';

interface StoredAuthSession {
  version: 2;
  role: SystemAuthRole;
  researcherId: string | null;
  identifier: string;
  signedInAt: string;
}

const defaultResearcherProfile = INITIAL_RESEARCHERS[0];

export const DEMO_AUTH_USERS: Record<SystemAuthRole, AuthUser> = {
  admin: {
    id: 'auth-admin-01',
    email: DEMO_ADMIN_CREDENTIALS.identifier,
    phone: '01001234567',
    name: 'أ. أحمد الجزار',
    role: 'admin',
    title: 'مدير المنظومة',
    badgeLabel: 'مدير المنظومة',
    avatarInitial: 'أ',
    researcherId: null,
  },
  researcher: defaultResearcherProfile
    ? researcherProfileToAuthUser(defaultResearcherProfile)
    : {
        id: 'auth-res-01',
        email: 'heba.elshamy@ehsan-initiative.org',
        phone: '01011223344',
        name: 'أ. هبة الشامي',
        role: 'researcher',
        title: 'باحثة ميدانية',
        badgeLabel: 'باحث ميداني',
        avatarInitial: 'ه',
        researcherId: 'res-01',
      },
};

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

function parseStoredSession(raw: string | null): StoredAuthSession | null {
  if (!raw) return null;
  if (raw === 'authenticated') {
    return {
      version: 2,
      role: 'admin',
      researcherId: null,
      identifier: DEMO_ADMIN_CREDENTIALS.identifier,
      signedInAt: new Date().toISOString(),
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (parsed.role === 'admin' || parsed.role === 'researcher') {
      return {
        version: 2,
        role: parsed.role,
        researcherId: parsed.researcherId ?? null,
        identifier: parsed.identifier || '',
        signedInAt: parsed.signedInAt || new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

function clearStoredSessions(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function persistSession(session: StoredAuthSession, rememberMe: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(session);
    if (rememberMe) {
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
      localStorage.setItem(AUTH_REMEMBER_ID_KEY, session.identifier);
      sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      localStorage.removeItem(AUTH_REMEMBER_ID_KEY);
    }
  } catch (err) {
    console.warn('Failed to persist auth session:', err);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [activeUser, setActiveUser] = useState<AuthUser>(DEMO_AUTH_USERS.admin);
  const [role, setRole] = useState<SystemAuthRole>('admin');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [rememberedIdentifier, setRememberedIdentifier] = useState<string>('');
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const savedIdentifier = localStorage.getItem(AUTH_REMEMBER_ID_KEY) || '';
      setRememberedIdentifier(savedIdentifier);

      const stored =
        parseStoredSession(localStorage.getItem(AUTH_SESSION_STORAGE_KEY)) ||
        parseStoredSession(sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY));

      if (!stored) {
        setIsAuthenticated(false);
        return;
      }

      if (stored.role === 'admin') {
        setRole('admin');
        setActiveUser(DEMO_AUTH_USERS.admin);
        setIsAuthenticated(true);
        return;
      }

      const profiles = readLiveResearcherProfiles();
      const matched = stored.researcherId
        ? profiles.find((p) => p.id === stored.researcherId)
        : findResearcherByIdentifier(profiles, stored.identifier);

      if (!matched || matched.status === 'inactive') {
        clearStoredSessions();
        setIsAuthenticated(false);
        return;
      }

      setRole('researcher');
      setActiveUser(researcherProfileToAuthUser(matched));
      setIsAuthenticated(true);
    } catch (err) {
      console.warn('Failed to restore auth session:', err);
    } finally {
      setIsAuthReady(true);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const switchDemoUser = useCallback((nextRole: SystemAuthRole) => {
    const nextUser = DEMO_AUTH_USERS[nextRole];
    setRole(nextRole);
    setActiveUser(nextUser);
    persistSession(
      {
        version: 2,
        role: nextRole,
        researcherId: nextUser.researcherId,
        identifier: nextUser.phone || nextUser.email,
        signedInAt: new Date().toISOString(),
      },
      true
    );
  }, []);

  const loginWithCredentials = useCallback(
    async ({ identifier, password, rememberMe }: LoginCredentialsPayload): Promise<LoginResult> => {
      const trimmedId = identifier.trim();
      const trimmedPassword = password.trim();

      if (!trimmedId) {
        return {
          success: false,
          error: 'يرجى إدخال رقم الموبايل أو البريد الإلكتروني.',
        };
      }

      if (trimmedPassword.length < 4) {
        return {
          success: false,
          error: 'يرجى إدخال كلمة مرور صحيحة (4 أحرف على الأقل).',
        };
      }

      await new Promise((resolve) => setTimeout(resolve, 350));

      // 1. Check Admin account first
      if (isAdminIdentifier(trimmedId)) {
        const validAdmin = await verifyAdminPassword(trimmedPassword);
        if (!validAdmin) {
          return {
            success: false,
            error: 'كلمة المرور غير صحيحة، يرجى المحاولة مرة أخرى.',
          };
        }

        const session: StoredAuthSession = {
          version: 2,
          role: 'admin',
          researcherId: null,
          identifier: trimmedId,
          signedInAt: new Date().toISOString(),
        };
        persistSession(session, rememberMe);
        setRememberedIdentifier(rememberMe ? trimmedId : '');
        setRole('admin');
        setActiveUser(DEMO_AUTH_USERS.admin);
        setIsAuthenticated(true);
        return { success: true, role: 'admin' };
      }

      // 2. Check live Field Researcher accounts
      const liveProfiles = readLiveResearcherProfiles();
      const researcher = findResearcherByIdentifier(liveProfiles, trimmedId);

      if (!researcher) {
        return {
          success: false,
          error: 'بيانات الدخول غير مسجلة، تأكد من رقم الموبايل أو البريد الإلكتروني.',
        };
      }

      if (researcher.status === 'inactive') {
        return {
          success: false,
          error: 'الحساب موقوف مؤقتاً، يرجى التواصل مع إدارة الجمعية.',
        };
      }

      const validResearcher = await verifyResearcherPassword(researcher, trimmedPassword);
      if (!validResearcher) {
        return {
          success: false,
          error: 'كلمة المرور غير صحيحة، تأكد منها أو اطلب إعادة تعيينها من الإدارة.',
        };
      }

      const authUser = researcherProfileToAuthUser(researcher);
      const session: StoredAuthSession = {
        version: 2,
        role: 'researcher',
        researcherId: researcher.id,
        identifier: trimmedId,
        signedInAt: new Date().toISOString(),
      };
      persistSession(session, rememberMe);
      setRememberedIdentifier(rememberMe ? trimmedId : '');
      setRole('researcher');
      setActiveUser(authUser);
      setIsAuthenticated(true);
      return { success: true, role: 'researcher' };
    },
    []
  );

  // TEMP_DEV_PREVIEW_ACTION
  const loginAsResearcherPreview = useCallback(
    (researcherId: string): boolean => {
      if (!isAuthenticated || role !== 'admin') return false;
      const liveProfiles = readLiveResearcherProfiles();
      const target = liveProfiles.find((p) => p.id === researcherId);
      if (!target || target.status === 'inactive') return false;

      const authUser = researcherProfileToAuthUser(target);
      const identifier =
        target.phone && target.phone !== 'غير مسجل'
          ? target.phone
          : target.email && target.email !== 'غير مسجل'
          ? target.email
          : target.name;

      persistSession(
        {
          version: 2,
          role: 'researcher',
          researcherId: target.id,
          identifier,
          signedInAt: new Date().toISOString(),
        },
        true
      );
      setRole('researcher');
      setActiveUser(authUser);
      setIsAuthenticated(true);
      return true;
    },
    [isAuthenticated, role]
  );

  const logout = useCallback(() => {
    clearStoredSessions();
    setIsAuthenticated(false);
    setRole('admin');
    setActiveUser(DEMO_AUTH_USERS.admin);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: activeUser,
      role,
      isAuthenticated,
      rememberedIdentifier,
      isLoading: !isAuthReady,
      isAuthReady,
      isDemoMode: true,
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
