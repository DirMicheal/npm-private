import { Injectable, Inject, NotFoundException, ConflictException } from '@nestjs/common';
import { StorageService, User, CreateUserInput, UpdateUserInput } from '@npm-private/storage';

@Injectable()
export class UsersService {
  constructor(@Inject('STORAGE_SERVICE') private storage: StorageService) {}

  async create(input: CreateUserInput): Promise<User> {
    const existing = this.storage.getUsers().findByUsername(input.username);
    if (existing) {
      throw new ConflictException('Username already exists');
    }

    const user = await this.storage.getUsers().create(input);
    
    this.storage.getAuditLogs().log({
      userId: user.id,
      username: user.username,
      action: 'user_created',
      details: JSON.stringify({ role: input.role }),
    });

    return user;
  }

  findAll(page = 1, pageSize = 20) {
    return this.storage.getUsers().findAll(page, pageSize);
  }

  findOne(id: string): User {
    const user = this.storage.getUsers().findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  findByUsername(username: string): User {
    const user = this.storage.getUsers().findByUsername(username);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(id: string, input: UpdateUserInput): Promise<User> {
    const user = await this.storage.getUsers().update(id, input);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    
    this.storage.getAuditLogs().log({
      userId: id,
      username: user.username,
      action: 'user_updated',
      details: JSON.stringify(Object.keys(input)),
    });

    return user;
  }

  remove(id: string): void {
    const user = this.storage.getUsers().findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.storage.getUsers().delete(id);
    
    this.storage.getAuditLogs().log({
      userId: id,
      username: user.username,
      action: 'user_deleted',
    });
  }
}
