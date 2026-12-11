import apiClient from "./baseApi";
import type { LoginInput, RegisterInput, UserResponse } from "../types/auth";

const authApi = `/api/auth`;

export function isValidUser(data: unknown): data is UserResponse {
  if (!data || typeof data !== "object") return false;
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.username === "string" &&
    candidate.username.length > 0 &&
    typeof candidate.email === "string"
  );
}

const authService = {
  login: async (credential: LoginInput) => {
    const res = await apiClient.post(`${authApi}/login`, credential);
    return res.data;
  },

  getMe: async (): Promise<UserResponse> => {
    const res = await apiClient.get(`${authApi}/get_me`);
    if (!isValidUser(res.data)) {
      throw new Error("Invalid user session response");
    }
    return res.data;
  },

  logout: async () => {
    const res = await apiClient.post(`${authApi}/logout`);
    return res.data;
  },

  register: async (credential: RegisterInput) => {
    const res = await apiClient.post(`${authApi}/register`, credential);
    return res.data;
  },
};

export default authService;
