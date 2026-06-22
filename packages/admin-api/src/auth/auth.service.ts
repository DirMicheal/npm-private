import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { StorageService } from '@npm-private/storage';

@Injectable()
export class AuthService {
  constructor(
    @Inject('STORAGE_SERVICE') private storage: StorageService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, password: string): Promise<any> {
    const user = await this.storage.getUsers().verifyPassword(username, password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }
    return user;
  }

  async login(user: any) {
    const payload = {
      username: user.username,
      sub: user.id,
      role: user.role,
    };
    
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    });
    
    this.storage.getAuditLogs().log({
      userId: user.id,
      username: user.username,
      action: 'login',
      details: JSON.stringify({ type: 'password' }),
    });

    return {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    };
  }

  async loginWithToken(token: string) {
    const tokenData = this.storage.getTokens().validateToken(token);
    if (!tokenData) {
      throw new UnauthorizedException('Invalid token');
    }

    const user = this.storage.getUsers().findById(tokenData.userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or disabled');
    }

    const payload = {
      username: user.username,
      sub: user.id,
      role: user.role,
    };
    
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    });

    this.storage.getAuditLogs().log({
      userId: user.id,
      username: user.username,
      action: 'login',
      details: JSON.stringify({ type: 'token', tokenId: tokenData.id }),
    });

    return {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    };
  }
}
