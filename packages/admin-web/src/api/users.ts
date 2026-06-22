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

export interface UserListResponse {
  users: User[];
  total: number;
}

export const usersApi = {
  list: (page = 1, pageSize = 20) =>
    api.get<UserListResponse>('/users', { params: { page, pageSize } }),

  get: (id: string) =>
    api.get<User>(`/users/${id}`),

  create: (data: { username: string; password: string; email?: string; role?: string }) =>
    api.post<User>('/users', data),

  update: (id: string, data: { email?: string; password?: string; role?: string; isActive?: boolean }) =>
    api.patch<User>(`/users/${id}`, data),

  remove: (id: string) =>
    api.delete(`/users/${id}`),
};
