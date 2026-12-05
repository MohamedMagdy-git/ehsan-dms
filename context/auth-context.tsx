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

const AUTH_DEMO_ROLE_STORAGE_KEY = 'ehsan_auth_demo_role_v1';
const AUTH_SESSION_STORAGE_KEY = 'ehsan_auth_session_v1';
const AUTH_REMEMBER_ID_KEY = 'ehsan_auth_remember_id_v1';

const ACCEPTED_ADMIN_IDENTIFIERS = new Set([
  'ahmed.elgazzar@ehsan.eg',
  'ahmed.elgazzar@ehsan-initiative.org',
  'ahmed.elgazzar',
  'admin@ehsan.eg',
  'admin',
  '01001234567',
]);

const tarekProfile = INITIAL_RESEARCHERS.find((r) => r.id === 'res-03');

/**
 * بيانات الحسابات التجريبية المطابقة تماماً لبنية Auth + profiles
 */
export const DEMO_AUTH_USERS: Record<SystemAuthRole, AuthUser> = {
  admin: {
    id: 'auth-admin-01',
    email: 'ahmed.elgazzar@ehsan.eg',
    name: 'أحمد الجزار',
    role: 'admin',
    title: 'مدير المنظومة',
    badgeLabel: 'مدير المنظومة',
    avatarInitial: 'أ',
    researcherId: null,
  },
  researcher: {
    id: 'auth-res-03',
    email: tarekProfile?.email || 'tarek.elmenshawy@ehsan.eg',
    name: tarekProfile?.name || 'د. طارق المنشاوي',
    role: 'researcher',
    title: 'باحث ميداني',
    badgeLabel: 'باحث ميداني',
    avatarInitial: 'ط',
    researcherId: tarekProfile?.id || 'res-03',
    assignedDistricts: tarekProfile?.assignedDistricts || [
      'القليوبية (شبرا الخيمة)',
      'الجيزة (الوراق)',
      'فيصل',
    ],
  },
};

export interface LoginCredentialsPayload {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginResult {
  success: boolean;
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
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isValidAdminIdentifier(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  if (ACCEPTED_ADMIN_IDENTIFIERS.has(normalized)) return true;
  return /^01[0125][0-9]{8}$/.test(normalized.replace(/[\s-]/g, ''));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<SystemAuthRole>('admin');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [rememberedIdentifier, setRememberedIdentifier] = useState<string>('');
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const savedRole = localStorage.getItem(AUTH_DEMO_ROLE_STORAGE_KEY);
      if (savedRole !== 'admin') {
        localStorage.setItem(AUTH_DEMO_ROLE_STORAGE_KEY, 'admin');
      }
      const hasPersistentSession =
        localStorage.getItem(AUTH_SESSION_STORAGE_KEY) === 'authenticated';
      const hasTabSession =
        sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY) === 'authenticated';
      const savedIdentifier = localStorage.getItem(AUTH_REMEMBER_ID_KEY) || '';

      setRole('admin');
      setRememberedIdentifier(savedIdentifier);
      setIsAuthenticated(hasPersistentSession || hasTabSession);
    } catch (err) {
      console.warn('Failed to restore auth session:', err);
    } finally {
      setIsAuthReady(true);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const switchDemoUser = useCallback((_nextRole: SystemAuthRole) => {
    setRole('admin');
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_DEMO_ROLE_STORAGE_KEY, 'admin');
      }
    } catch (err) {
      console.warn('Failed to persist demo auth role:', err);
    }
  }, []);

  const loginWithCredentials = useCallback(
    async ({ identifier, password, rememberMe }: LoginCredentialsPayload): Promise<LoginResult> => {
      const trimmedId = identifier.trim();
      const trimmedPassword = password.trim();

      if (!trimmedId) {
        return {
          success: false,
          error: 'يرجى إدخال البريد الإلكتروني أو اسم المستخدم أو رقم الهاتف.',
        };
      }

      if (trimmedPassword.length < 4) {
        return {
          success: false,
          error: 'يرجى إدخال كلمة مرور صحيحة (4 أحرف على الأقل).',
        };
      }

      await new Promise((resolve) => setTimeout(resolve, 450));

      if (!isValidAdminIdentifier(trimmedId)) {
        return {
          success: false,
          error: 'تعذر التحقق من الحساب. تأكد من إدخال بريد المشرف أو رقم الهاتف المسجل.',
        };
      }

      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(AUTH_DEMO_ROLE_STORAGE_KEY, 'admin');
          if (rememberMe) {
            localStorage.setItem(AUTH_SESSION_STORAGE_KEY, 'authenticated');
            localStorage.setItem(AUTH_REMEMBER_ID_KEY, trimmedId);
            sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
          } else {
            sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, 'authenticated');
            localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
            localStorage.removeItem(AUTH_REMEMBER_ID_KEY);
          }
        }
      } catch (err) {
        console.warn('Failed to persist auth session:', err);
      }

      setRememberedIdentifier(rememberMe ? trimmedId : '');
      setRole('admin');
      setIsAuthenticated(true);
      return { success: true };
    },
    []
  );

  const logout = useCallback(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
        sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      }
    } catch (err) {
      console.warn('Failed to clear auth session:', err);
    }
    setIsAuthenticated(false);
  }, []);

  const user = DEMO_AUTH_USERS.admin;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role,
      isAuthenticated,
      rememberedIdentifier,
      isLoading: !isAuthReady,
      isAuthReady,
      isDemoMode: true,
      demoUsers: DEMO_AUTH_USERS,
      switchDemoUser,
      loginWithCredentials,
      logout,
    }),
    [
      user,
      role,
      isAuthenticated,
      rememberedIdentifier,
      isAuthReady,
      switchDemoUser,
      loginWithCredentials,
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
