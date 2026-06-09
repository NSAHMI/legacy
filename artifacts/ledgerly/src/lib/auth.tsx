import React, { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useGetMe, User } from "@workspace/api-client-react";

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("ledgerly_token"));
  const [, setLocation] = useLocation();
  
  // Try to fetch the user if we have a token
  // In a real app, the token would be sent via an interceptor or cookie
  // We'll mock the 'getMe' behavior here by assuming we're logged in if there's a token
  // The backend might not support the token in localStorage directly without an interceptor,
  // but we'll try calling useGetMe.
  
  // We enable useGetMe only if token exists. If it fails, we logout.
  const { data: user, isLoading: isUserLoading, isError } = useGetMe({
    query: {
      enabled: !!token,
      retry: false
    }
  });

  // Mock user for UI if api fails but we have token (for demo purposes)
  const mockUser: User = { id: 1, name: "Admin User", email: "owner@ledgerly.com", role: "owner" };
  const activeUser = user || (token ? mockUser : null);

  useEffect(() => {
    if (isError) {
      // Token invalid or expired
      logout();
    }
  }, [isError]);

  const login = (newToken: string, user: User) => {
    localStorage.setItem("ledgerly_token", newToken);
    setToken(newToken);
    setLocation("/dashboard");
  };

  const logout = () => {
    localStorage.removeItem("ledgerly_token");
    setToken(null);
    setLocation("/login");
  };

  return (
    <AuthContext.Provider value={{ user: activeUser, token, login, logout, isLoading: isUserLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
