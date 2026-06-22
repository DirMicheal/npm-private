import { Injectable, Inject, NotFoundException, ConflictException } from '@nestjs/common';
import { StorageService, PackageInfo, PackageVersion } from '@npm-private/storage';

@Injectable()
export class PackagesService {
  constructor(@Inject('STORAGE_SERVICE') private storage: StorageService) {}

  findAll(page = 1, pageSize = 20, keyword?: string) {
    return this.storage.getPackages().listPackages(page, pageSize, keyword);
  }

  findOne(name: string): PackageInfo {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }
    return pkg;
  }

  create(name: string, description?: string, isPrivate = true): PackageInfo {
    const existing = this.storage.getPackages().getPackage(name);
    if (existing) {
      throw new ConflictException('Package already exists');
    }

    const pkg = this.storage.getPackages().createPackage(name, description, isPrivate);
    
    this.storage.getAuditLogs().log({
      action: 'package_created',
      packageName: name,
      details: JSON.stringify({ isPrivate }),
    });

    return pkg;
  }

  update(name: string, updates: Partial<Pick<PackageInfo, 'description' | 'isPrivate'>>): PackageInfo {
    const pkg = this.storage.getPackages().updatePackage(name, updates);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    this.storage.getAuditLogs().log({
      action: 'package_updated',
      packageName: name,
      details: JSON.stringify(Object.keys(updates)),
    });

    return pkg;
  }

  remove(name: string): void {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    this.storage.getPackages().deletePackage(name);
    
    this.storage.getAuditLogs().log({
      action: 'package_deleted',
      packageName: name,
    });
  }

  getVersions(name: string): PackageVersion[] {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }
    return this.storage.getPackages().listVersions(pkg.id);
  }

  getTags(name: string): Record<string, string> {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }
    return this.storage.getPackages().listTags(pkg.id);
  }

  setTag(name: string, tag: string, version: string): void {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    this.storage.getPackages().setTag(pkg.id, tag, version);
    
    this.storage.getAuditLogs().log({
      action: 'package_tag_set',
      packageName: name,
      version,
      details: JSON.stringify({ tag }),
    });
  }

  deleteTag(name: string, tag: string): void {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    this.storage.getPackages().deleteTag(pkg.id, tag);
    
    this.storage.getAuditLogs().log({
      action: 'package_tag_deleted',
      packageName: name,
      details: JSON.stringify({ tag }),
    });
  }

  getMaintainers(name: string) {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    const maintainers = this.storage.getPackages().listMaintainers(pkg.id);
    return maintainers.map(m => {
      const user = this.storage.getUsers().findById(m.userId);
      return {
        ...m,
        username: user?.username,
        email: user?.email,
      };
    });
  }

  addMaintainer(name: string, username: string, role = 'maintainer'): void {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    const user = this.storage.getUsers().findByUsername(username);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.storage.getPackages().addMaintainer(pkg.id, user.id, role);
    
    this.storage.getAuditLogs().log({
      action: 'package_maintainer_added',
      packageName: name,
      details: JSON.stringify({ username, role }),
    });
  }

  removeMaintainer(name: string, username: string): void {
    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    const user = this.storage.getUsers().findByUsername(username);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.storage.getPackages().removeMaintainer(pkg.id, user.id);
    
    this.storage.getAuditLogs().log({
      action: 'package_maintainer_removed',
      packageName: name,
      details: JSON.stringify({ username }),
    });
  }
}
