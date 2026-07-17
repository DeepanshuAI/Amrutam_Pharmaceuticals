import React, { createContext, useState, useEffect, type ReactNode } from 'react';
import { authApi, type AuthUser, type LoginPayload, type RegisterPayload } from '../api/auth.api.js';
import { tokenStore } from '../api/client.js';

// ─────────────────────────────────────────────────────────────
// Auth Context Types
// ─────────────────────────────────────────────────────────────

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─────────────────────────────────────────────────────────────
// Auth Provider Component
// ─────────────────────────────────────────────────────────────

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Function to fetch current user profile
  const refreshUser = async () => {
    try {
      const currentUser = await authApi.getMe();
      setUser(currentUser);
    } catch (error) {
      setUser(null);
      tokenStore.clear();
    }
  };

  // Attempt to restore session on mount
  useEffect(() => {
    const initAuth = async () => {
      const hasRefreshToken = tokenStore.getRefreshToken();
      if (hasRefreshToken) {
        try {
          const tokens = await authApi.refresh(hasRefreshToken);
          tokenStore.setAccessToken(tokens.accessToken);
          tokenStore.setRefreshToken(tokens.refreshToken);
          await refreshUser();
        } catch (error) {
          setUser(null);
          tokenStore.clear();
        }
      }
      setIsLoading(false);
    };

    initAuth();

    // Listen for global logout events (e.g. from Axios interceptor on token expiry)
    const handleGlobalLogout = () => {
      setUser(null);
      tokenStore.clear();
    };

    window.addEventListener('auth:logout', handleGlobalLogout);
    return () => {
      window.removeEventListener('auth:logout', handleGlobalLogout);
    };
  }, []);

  const login = async (payload: LoginPayload) => {
    setIsLoading(true);
    try {
      const result = await authApi.login(payload);
      tokenStore.setAccessToken(result.tokens.accessToken);
      tokenStore.setRefreshToken(result.tokens.refreshToken);
      setUser(result.user);
    } catch (error) {
      setUser(null);
      tokenStore.clear();
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterPayload) => {
    setIsLoading(true);
    try {
      const result = await authApi.register(payload);
      tokenStore.setAccessToken(result.tokens.accessToken);
      tokenStore.setRefreshToken(result.tokens.refreshToken);
      setUser(result.user);
    } catch (error) {
      setUser(null);
      tokenStore.clear();
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } catch (error) {
      // Ignore network errors on logout to ensure user is logged out locally
    } finally {
      tokenStore.clear();
      setUser(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
