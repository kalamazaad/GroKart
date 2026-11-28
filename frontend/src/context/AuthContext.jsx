import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi, getStoredToken, getStoredUser, setSession, clearSession } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    // If token exists but no user info, parse claims if needed or maintain
    if (token && !user) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const recoveredUser = {
          userId: payload.userId,
          email: payload.email || payload.sub,
          role: payload.role,
        };
        setUser(recoveredUser);
        setSession(token, recoveredUser);
      } catch (e) {
        // invalid token
        clearSession();
        setToken('');
        setUser(null);
      }
    }
  }, [token, user]);

  const login = async (email, password) => {
    setLoading(true);
    setAuthError(null);
    try {
      const data = await authApi.login(email, password);
      // data: { status: "success", token, userId, role }
      const userInfo = {
        userId: data.userId,
        email: email,
        role: data.role || 'CUSTOMER',
      };
      setToken(data.token);
      setUser(userInfo);
      setSession(data.token, userInfo);
      setLoading(false);
      return userInfo;
    } catch (err) {
      setLoading(false);
      setAuthError(err.message || 'Login failed');
      throw err;
    }
  };

  const register = async (name, email, password, role = 'CUSTOMER') => {
    setLoading(true);
    setAuthError(null);
    try {
      await authApi.register(name, email, password, role);
      // Auto login right after successful registration
      const userInfo = await login(email, password);
      setLoading(false);
      return userInfo;
    } catch (err) {
      setLoading(false);
      setAuthError(err.message || 'Registration failed');
      throw err;
    }
  };

  const logout = () => {
    clearSession();
    setToken('');
    setUser(null);
    setAuthError(null);
  };

  const value = {
    token,
    user,
    isAuthenticated: !!token && !!user,
    isAdmin: user?.role === 'ADMIN',
    isCustomer: user?.role === 'CUSTOMER',
    loading,
    authError,
    setAuthError,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
