import { Module } from '@nestjs/common';
import { StorageModule } from './storage/storage.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PackagesModule } from './packages/packages.module';
import { TokensModule } from './tokens/tokens.module';
import { AuditModule } from './audit/audit.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    StorageModule,
    AuthModule,
    UsersModule,
    PackagesModule,
    TokensModule,
    AuditModule,
    DashboardModule,
  ],
})
export class AppModule {}
