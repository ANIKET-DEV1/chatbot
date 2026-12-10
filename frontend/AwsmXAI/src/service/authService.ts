import apiClient from './baseApi';
import type { LoginInput, RegisterInput } from '../types/auth';

const authService = {
  login: async (credential:LoginInput) => {
    const res = await apiClient.post('/auth/login', credential);
    return res.data;
  },

  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data; 
  },

  logout: async () => {
    const res = await apiClient.post('/auth/logout');
    return res.data;
  },

  register: async(credential : RegisterInput) => {
    const res = await apiClient.post('/auth/register', credential);
    return res.data;
  }

};

export default authService;