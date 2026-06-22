import api from '@/utils/request';

export interface DashboardStats {
  stats: {
    totalPackages: number;
    totalUsers: number;
    totalDownloads: number;
    totalVersions: number;
  };
  recentPackages: any[];
  recentActivities: any[];
}

export interface StorageInfo {
  databaseSize: number;
  tarballsSize: number;
  totalSize: number;
  dataPath: string;
}

export const dashboardApi = {
  getStats: () => api.get<DashboardStats>('/dashboard/stats'),
  getStorageInfo: () => api.get<StorageInfo>('/dashboard/storage'),
};
