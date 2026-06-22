import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { StorageService, AccessToken } from '@npm-private/storage';

@Injectable()
export class TokensService {
  constructor(@Inject('STORAGE_SERVICE') private storage: StorageService) {}

  create(userId: string, name?: string, expiresInDays?: number): AccessToken {
    const token = this.storage.getTokens().createToken(userId, name, expiresInDays);
    
    this.storage.getAuditLogs().log({
      userId,
      action: 'token_created',
      details: JSON.stringify({ name }),
    });

    return token;
  }

  findAll(userId: string): AccessToken[] {
    return this.storage.getTokens().listTokens(userId);
  }

  remove(userId: string, tokenId: string): void {
    const success = this.storage.getTokens().deleteToken(tokenId, userId);
    if (!success) {
      throw new NotFoundException('Token not found');
    }

    this.storage.getAuditLogs().log({
      userId,
      action: 'token_deleted',
    });
  }

  validate(token: string): AccessToken | null {
    return this.storage.getTokens().validateToken(token);
  }
}
