import { Injectable, Inject } from '@nestjs/common';
import { StorageService } from '@npm-private/storage';

@Injectable()
export class DashboardService {
  constructor(@Inject('STORAGE_SERVICE') private storage: StorageService) {}

  getStats() {
    const { total: totalPackages } = this.storage.getPackages().listPackages(1, 1);
    const { total: totalUsers } = this.storage.getUsers().findAll(1, 1);
    
    const packageResult = this.storage.getPackages().listPackages(1, 100);
    const totalDownloads = packageResult.packages.reduce((sum, pkg) => sum + pkg.downloads, 0);

    const recentPackages = packageResult.packages.slice(0, 5);

    const auditLogs = this.storage.getAuditLogs().query({
      page: 1,
      pageSize: 10,
    });

    return {
      stats: {
        totalPackages,
        totalUsers,
        totalDownloads,
        totalVersions: 0,
      },
      recentPackages,
      recentActivities: auditLogs.logs,
    };
  }

  getStorageInfo() {
    const dbPath = this.storage.getDatabase().getDbPath();
    const fs = require('fs');
    const path = require('path');
    
    let storageSize = 0;
    if (fs.existsSync(dbPath)) {
      storageSize += fs.statSync(dbPath).size;
    }

    const dataDir = path.dirname(dbPath);
    const tarballsDir = path.join(dataDir, 'tarballs');
    
    let tarballsSize = 0;
    if (fs.existsSync(tarballsDir)) {
      tarballsSize = this.getDirSize(tarballsDir);
    }

    return {
      databaseSize: storageSize,
      tarballsSize,
      totalSize: storageSize + tarballsSize,
      dataPath: dataDir,
    };
  }

  private getDirSize(dirPath: string): number {
    const fs = require('fs');
    const path = require('path');
    let totalSize = 0;

    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stats = fs.statSync(filePath);
      if (stats.isDirectory()) {
        totalSize += this.getDirSize(filePath);
      } else {
        totalSize += stats.size;
      }
    }

    return totalSize;
  }
}
