import { Injectable, Inject } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { StorageService, User } from '@npm-private/storage';

interface JwtPayload {
  sub: string;
  username: string;
  role: string;
}

interface ValidatedUser {
  id: string;
  username: string;
  role: string;
  email?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject('STORAGE_SERVICE') private readonly storage: StorageService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    });
  }

  async validate(payload: JwtPayload): Promise<ValidatedUser | null> {
    const user: User | null = this.storage.getUsers().findById(payload.sub);
    if (!user || !user.isActive) {
      return null;
    }
    return {
      id: user.id,
      username: user.username,
      role: user.role,
      email: user.email,
    };
  }
}
