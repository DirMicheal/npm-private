import { Injectable, Inject } from '@nestjs/common';
import { StorageService, AuditLog, AuditLogQuery } from '@npm-private/storage';

@Injectable()
export class AuditService {
  constructor(@Inject('STORAGE_SERVICE') private storage: StorageService) {}

  findAll(query: AuditLogQuery = {}) {
    return this.storage.getAuditLogs().query(query);
  }

  log(log: Omit<AuditLog, 'id' | 'createdAt'>): AuditLog {
    return this.storage.getAuditLogs().log(log);
  }
}
