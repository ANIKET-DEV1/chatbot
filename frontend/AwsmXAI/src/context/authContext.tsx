import { useEffect, useState } from "react";
import authService, { isValidUser } from "../service/authService";
import type { LoginInput, UserResponse } from "../types/auth";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    authService
      .getMe()
      .then((data) => {
        if (!active) return;
        setUser(isValidUser(data) ? data : null);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials: LoginInput) => {
    await authService.login(credentials); // browser saves HttpOnly cookie
    const me = await authService.getMe(); // fetch and validate user profile
    if (!isValidUser(me)) {
      setUser(null);
      throw new Error("Failed to verify authenticated user");
    }
    setUser(me);
  };

  const logout = async () => {
    try {
      await authService.logout(); // backend deletes cookie
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
