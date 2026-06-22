import api from '@/utils/request';

export interface User {
  id: string;
  username: string;
  email?: string;
  role: 'admin' | 'user' | 'guest';
  createdAt: number;
  updatedAt: number;
  lastLoginAt?: number;
  isActive: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export const authApi = {
  login: (username: string, password: string) =>
    api.post<LoginResponse>('/auth/login', { username, password }),

  tokenLogin: (token: string) =>
    api.post<LoginResponse>('/auth/token-login', { token }),

  getProfile: () =>
    api.get<{ user: User }>('/auth/profile'),
};
