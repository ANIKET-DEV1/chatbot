import { createContext, useContext, useEffect, useState } from "react";
import authService from "../services/authService";
import type { LoginInput, UserResponse } from "../types/auth";

interface AuthContextType {
  user: UserResponse | null;
  isLoading: boolean;
  login: (credentials: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    authService
      .getMe()
      .then((data) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (credentials: LoginInput) => {
    await authService.login(credentials); // browser saves HttpOnly cookie
    const me = await authService.getMe(); // fetch user profile
    setUser(me);
  };

  const logout = async () => {
    await authService.logout(); // backend deletes cookie
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}