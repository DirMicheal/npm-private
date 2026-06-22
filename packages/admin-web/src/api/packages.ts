import api from '@/utils/request';

export interface PackageInfo {
  id: string;
  name: string;
  description?: string;
  latestVersion?: string;
  createdAt: number;
  updatedAt: number;
  downloads: number;
  isPrivate: boolean;
}

export interface PackageListResponse {
  packages: PackageInfo[];
  total: number;
}

export interface PackageVersion {
  id: string;
  packageId: string;
  version: string;
  tarballPath: string;
  size: number;
  shasum?: string;
  manifest: any;
  createdAt: number;
  createdBy?: string;
}

export const packagesApi = {
  list: (page = 1, pageSize = 20, keyword?: string) =>
    api.get<PackageListResponse>('/packages', {
      params: { page, pageSize, keyword },
    }),

  get: (name: string) =>
    api.get<PackageInfo>(`/packages/${name}`),

  create: (data: { name: string; description?: string; isPrivate?: boolean }) =>
    api.post<PackageInfo>('/packages', data),

  update: (name: string, data: { description?: string; isPrivate?: boolean }) =>
    api.patch<PackageInfo>(`/packages/${name}`, data),

  remove: (name: string) =>
    api.delete(`/packages/${name}`),

  getVersions: (name: string) =>
    api.get<PackageVersion[]>(`/packages/${name}/versions`),

  getTags: (name: string) =>
    api.get<Record<string, string>>(`/packages/${name}/tags`),

  setTag: (name: string, tag: string, version: string) =>
    api.post(`/packages/${name}/tags`, { tag, version }),

  deleteTag: (name: string, tag: string) =>
    api.delete(`/packages/${name}/tags/${tag}`),

  getMaintainers: (name: string) =>
    api.get(`/packages/${name}/maintainers`),

  addMaintainer: (name: string, username: string, role?: string) =>
    api.post(`/packages/${name}/maintainers`, { username, role }),

  removeMaintainer: (name: string, username: string) =>
    api.delete(`/packages/${name}/maintainers/${username}`),
};
