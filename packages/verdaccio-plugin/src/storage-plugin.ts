import { StorageService, PackageVersion } from '@npm-private/storage';
import { IPluginStorage, ILocalPackageManager, Logger, PluginOptions } from '@verdaccio/types';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';

export interface StoragePluginConfig {
  storagePath: string;
  tarballsPath?: string;
}

export class StoragePlugin implements IPluginStorage<StoragePluginConfig> {
  private config: StoragePluginConfig;
  private logger: Logger;
  private storage!: StorageService;
  private tarballsDir: string;
  private initialized: boolean = false;

  constructor(config: StoragePluginConfig, options: PluginOptions<StoragePluginConfig>) {
    this.config = config;
    this.logger = options.logger;
    this.tarballsDir = config.tarballsPath || path.join(config.storagePath, 'tarballs');
  }

  private async init(): Promise<void> {
    if (this.initialized) return;

    this.storage = new StorageService({
      dataPath: this.config.storagePath,
    });
    await this.storage.init();

    if (!fs.existsSync(this.tarballsDir)) {
      fs.mkdirSync(this.tarballsDir, { recursive: true });
    }

    this.initialized = true;
    this.logger.info({ path: this.config.storagePath }, 'Storage plugin initialized at @{path}');
  }

  async getSecret(): Promise<string> {
    await this.init();
    const secretEnv = process.env.VERDACCIO_SECRET;
    if (secretEnv) return secretEnv;
    
    const secretPath = path.join(this.config.storagePath, '.verdaccio-secret');
    if (fs.existsSync(secretPath)) {
      return fs.readFileSync(secretPath, 'utf-8');
    }
    
    const secret = require('crypto').randomBytes(64).toString('hex');
    fs.writeFileSync(secretPath, secret, { mode: 0o600 });
    return secret;
  }

  async setSecret(secret: string): Promise<void> {
    await this.init();
    const secretPath = path.join(this.config.storagePath, '.verdaccio-secret');
    fs.writeFileSync(secretPath, secret, { mode: 0o600 });
  }

  async add(name: string, metadata: any): Promise<void> {
    await this.init();
    this.logger.debug({ name }, 'Adding package @{name}');

    let pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      pkg = this.storage.getPackages().createPackage(
        name,
        metadata.description,
        true
      );
    }

    if (metadata['dist-tags']?.latest) {
      this.storage.getPackages().updatePackage(name, {
        latestVersion: metadata['dist-tags'].latest,
        description: metadata.description,
      });
    }

    this.logger.info({ name }, 'Package @{name} added');
  }

  async remove(name: string): Promise<void> {
    await this.init();
    this.logger.info({ name }, 'Removing package @{name}');

    const pkg = this.storage.getPackages().getPackage(name);
    if (pkg) {
      const versions = this.storage.getPackages().listVersions(pkg.id);
      versions.forEach(v => {
        const tarballPath = path.join(this.tarballsDir, v.tarballPath);
        if (fs.existsSync(tarballPath)) {
          fs.unlinkSync(tarballPath);
        }
      });

      this.storage.getPackages().deletePackage(name);
    }

    this.logger.info({ name }, 'Package @{name} removed');
  }

  async get(name: string): Promise<any> {
    await this.init();
    this.logger.debug({ name }, 'Getting package @{name}');

    const pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      throw new Error(`Package not found: ${name}`);
    }

    const versions = this.storage.getPackages().listVersions(pkg.id);
    const tags = this.storage.getPackages().listTags(pkg.id);

    const manifest: any = {
      _id: name,
      name: name,
      description: pkg.description,
      'dist-tags': tags,
      versions: {},
      time: {
        created: new Date(pkg.createdAt).toISOString(),
        modified: new Date(pkg.updatedAt).toISOString(),
      },
    };

    versions.forEach(v => {
      const versionManifest = v.manifest;
      manifest.versions[v.version] = versionManifest;
      manifest.time[v.version] = new Date(v.createdAt).toISOString();
    });

    return manifest;
  }

  async update(name: string, updateHandler: any, onWrite: any, transformPackage: any, onEnd: any): Promise<void> {
    await this.init();
    this.logger.debug({ name }, 'Updating package @{name}');

    let pkg = this.storage.getPackages().getPackage(name);
    if (!pkg) {
      pkg = this.storage.getPackages().createPackage(name);
    }

    const manifest = await this.get(name).catch(() => ({}));
    
    updateHandler(manifest, (err: Error | null) => {
      if (err) {
        onEnd(err);
        return;
      }

      const transformed = transformPackage ? transformPackage(manifest) : manifest;
      
      onWrite(name, transformed, async (writeErr: Error | null) => {
        if (writeErr) {
          onEnd(writeErr);
          return;
        }
        onEnd(null);
      });
    });
  }

  async saveTarball(pkgName: string, tarballName: string, isLastVersion: boolean): Promise<any> {
    await this.init();
    this.logger.debug({ pkgName, tarballName }, 'Saving tarball for @{pkgName}/@{tarballName}');

    const pkgDir = path.join(this.tarballsDir, pkgName);
    if (!fs.existsSync(pkgDir)) {
      fs.mkdirSync(pkgDir, { recursive: true });
    }

    const tarballPath = path.join(pkgName, tarballName);
    const fullPath = path.join(this.tarballsDir, tarballPath);

    return {
      path: fullPath,
      relativePath: tarballPath,
      writeStream: fs.createWriteStream(fullPath),
      onEnd: (done: (err: Error | null) => void) => {
        this.logger.info({ tarballPath }, 'Tarball saved: @{tarballPath}');
        done(null);
      },
    };
  }

  async readTarball(pkgName: string, tarballName: string): Promise<any> {
    await this.init();
    this.logger.debug({ pkgName, tarballName }, 'Reading tarball for @{pkgName}/@{tarballName}');

    const tarballPath = path.join(this.tarballsDir, pkgName, tarballName);

    if (!fs.existsSync(tarballPath)) {
      throw new Error(`Tarball not found: ${tarballPath}`);
    }

    const stats = fs.statSync(tarballPath);
    const stream = fs.createReadStream(tarballPath);

    const pkg = this.storage.getPackages().getPackage(pkgName);
    if (pkg) {
      this.storage.getPackages().incrementDownloads(pkgName);
    }

    return {
      size: stats.size,
      stream,
    };
  }

  async hasTarball(pkgName: string, tarballName: string): Promise<boolean> {
    await this.init();
    const tarballPath = path.join(this.tarballsDir, pkgName, tarballName);
    return fs.existsSync(tarballPath);
  }

  async deleteTarball(pkgName: string, tarballName: string): Promise<void> {
    await this.init();
    const tarballPath = path.join(this.tarballsDir, pkgName, tarballName);
    if (fs.existsSync(tarballPath)) {
      fs.unlinkSync(tarballPath);
    }
  }

  getPackageStorage(packageName: string): ILocalPackageManager {
    const self = this;
    return {
      async readTarball(file: string): Promise<Readable> {
        const result = await self.readTarball(packageName, file);
        return result.stream;
      },
      async writeTarball(file: string): Promise<any> {
        const result = await self.saveTarball(packageName, file, false);
        return result.writeStream;
      },
      async deleteTarball(file: string): Promise<void> {
        await self.deleteTarball(packageName, file);
      },
      async readPackage(): Promise<any> {
        return await self.get(packageName);
      },
      async writePackage(manifest: any): Promise<void> {
        await self.addVersion(packageName, manifest);
      },
      async removePackage(): Promise<void> {
        await self.remove(packageName);
      },
      async updatePackage(pkg: any, cb: any): Promise<any> {
        return await self.update(packageName, null, null, null, cb);
      },
    } as any;
  }

  private async addVersion(packageName: string, manifest: any): Promise<void> {
    await this.init();

    const version = manifest.version;
    const pkg = this.storage.getPackages().getPackage(packageName);
    
    if (!pkg) {
      this.storage.getPackages().createPackage(
        packageName,
        manifest.description
      );
    }

    const pkgInfo = this.storage.getPackages().getPackage(packageName)!;
    
    const tarballName = `${packageName}-${version}.tgz`;
    const tarballRelPath = path.join(packageName, tarballName);
    
    const tarballFullPath = path.join(this.tarballsDir, tarballRelPath);
    let size = 0;
    if (fs.existsSync(tarballFullPath)) {
      size = fs.statSync(tarballFullPath).size;
    }

    this.storage.getPackages().addVersion(
      pkgInfo.id,
      version,
      tarballRelPath,
      size,
      manifest,
      manifest.dist?.shasum
    );

    if (manifest['dist-tags']) {
      Object.entries(manifest['dist-tags']).forEach(([tag, ver]) => {
        this.storage.getPackages().setTag(pkgInfo.id, tag, ver as string);
      });
    }

    this.storage.getPackages().updatePackage(packageName, {
      latestVersion: version,
    });

    this.logger.info({ name: packageName, version }, 'Version @{name}@@{version} published');
  }

  async search(filter: any): Promise<any[]> {
    await this.init();
    const { packages } = this.storage.getPackages().listPackages(1, 100);
    return packages.map(pkg => ({
      name: pkg.name,
      version: pkg.latestVersion,
      description: pkg.description,
    } as any));
  }
}

export default StoragePlugin;
