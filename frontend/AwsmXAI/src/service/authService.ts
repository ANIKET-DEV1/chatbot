import apiClient from './baseApi';
import type { LoginInput, RegisterInput } from '../types/auth';

const authApi ="/api/auth"
const authService = {
  login: async (credential:LoginInput) => {
    const res = await apiClient.post(`${authApi}/login`, credential);
    return res.data;
  },

  // getMe: async () => {
  //   const res = await apiClient.get(/auth/me);
  //   return res.data; 
  // },

  logout: async () => {
    const res = await apiClient.post(`${authApi}/logout`);
    return res.data;
  },

  register: async(credential : RegisterInput) => {
    const res = await apiClient.post(`${authApi}/register`, credential);
    return res.data;
  }

};

export default authService;