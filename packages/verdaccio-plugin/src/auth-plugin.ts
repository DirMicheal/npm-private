import { StorageService } from '@npm-private/storage';
import { IAuthMiddleware, IBasicAuth, IPluginAuth, Logger, PluginOptions } from '@verdaccio/types';
import createError from 'http-errors';
import { Request } from 'express';

export interface AuthPluginConfig {
  storagePath: string;
}

interface AuthUser {
  name: string;
  groups: string[];
  real_groups: string[];
}

export class AuthPlugin implements IPluginAuth<AuthPluginConfig> {
  private config: AuthPluginConfig;
  private logger: Logger;
  private storage!: StorageService;
  private initialized: boolean = false;

  constructor(config: AuthPluginConfig, options: PluginOptions<AuthPluginConfig>) {
    this.config = config;
    this.logger = options.logger;
  }

  private async init(): Promise<void> {
    if (this.initialized) return;
    
    this.storage = new StorageService({
      dataPath: this.config.storagePath,
    });
    await this.storage.init();
    this.initialized = true;
    this.logger.info({ storagePath: this.config.storagePath }, 'Auth plugin initialized with storage at @{storagePath}');
  }

  async authenticate(user: string, password: string, cb: (err: Error | null, groups?: string[] | false) => void): Promise<void> {
    try {
      await this.init();
      
      const userRecord = await this.storage.getUsers().verifyPassword(user, password);
      
      if (!userRecord) {
        this.logger.warn({ username: user }, 'Authentication failed for user @{username}');
        cb(createError(401, 'Invalid username or password'));
        return;
      }

      if (!userRecord.isActive) {
        this.logger.warn({ username: user }, 'User @{username} is disabled');
        cb(createError(403, 'User account is disabled'));
        return;
      }

      const groups = [userRecord.role, userRecord.username];
      this.logger.info({ username: user, role: userRecord.role }, 'User @{username} authenticated with role @{role}');
      
      cb(null, groups);
    } catch (error) {
      this.logger.error({ err: error }, 'Authentication error: @{err}');
      cb(error as Error);
    }
  }

  adduser(user: string, password: string, cb: (err: Error | null, added?: boolean) => void): void {
    (async () => {
      try {
        await this.init();
        
        const existingUser = this.storage.getUsers().findByUsername(user);
        if (existingUser) {
          const verified = await this.storage.getUsers().verifyPassword(user, password);
          if (verified) {
            cb(null, true);
            return;
          }
          cb(createError(409, 'User already exists with different password'));
          return;
        }

        await this.storage.getUsers().create({
          username: user,
          password,
        });

        this.logger.info({ username: user }, 'New user registered: @{username}');
        cb(null, true);
      } catch (error) {
        this.logger.error({ err: error }, 'Add user error: @{err}');
        cb(error as Error);
      }
    })();
  }

  allow_publish(user: AuthUser, pkg: { name: string }, cb: (err: Error | null, allowed?: boolean) => void): void {
    (async () => {
      try {
        await this.init();
        
        if (user.groups.includes('admin')) {
          cb(null, true);
          return;
        }

        const pkgInfo = this.storage.getPackages().getPackage(pkg.name);
        if (!pkgInfo) {
          cb(null, true);
          return;
        }

        const userRecord = this.storage.getUsers().findByUsername(user.name);
        if (!userRecord) {
          cb(null, false);
          return;
        }

        const isMaintainer = this.storage.getPackages().isMaintainer(pkgInfo.id, userRecord.id);
        cb(null, isMaintainer);
      } catch (error) {
        this.logger.error({ err: error }, 'Allow publish error: @{err}');
        cb(error as Error);
      }
    })();
  }

  allow_access(user: AuthUser, pkg: { name: string }, cb: (err: Error | null, allowed?: boolean) => void): void {
    (async () => {
      try {
        await this.init();
        
        const pkgInfo = this.storage.getPackages().getPackage(pkg.name);
        
        if (!pkgInfo) {
          cb(null, true);
          return;
        }

        if (!pkgInfo.isPrivate) {
          cb(null, true);
          return;
        }

        if (user.name) {
          cb(null, true);
          return;
        }

        cb(createError(403, 'Access denied'));
      } catch (error) {
        this.logger.error({ err: error }, 'Allow access error: @{err}');
        cb(error as Error);
      }
    })();
  }

  apiJWTmiddleware(helpers: any): IAuthMiddleware {
    return (req: Request, res: any, next: any) => {
      next();
    };
  }
}

export default AuthPlugin;
