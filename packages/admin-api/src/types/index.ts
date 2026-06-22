export interface AuthenticatedRequest extends Express.Request {
  user: {
    id: string;
    username: string;
    role: 'admin' | 'user' | 'guest';
    email?: string;
  };
}

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    username: string;
    email?: string;
    role: 'admin' | 'user' | 'guest';
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
}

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

export interface MaintainerWithUser {
  id: string;
  packageId: string;
  userId: string;
  role: string;
  createdAt: number;
  username?: string;
  email?: string;
}
