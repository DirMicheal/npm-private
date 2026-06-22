import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  findAll(
    @Query('action') @IsOptional() @IsString() action?: string,
    @Query('username') @IsOptional() @IsString() username?: string,
    @Query('packageName') @IsOptional() @IsString() packageName?: string,
    @Query('page') @Type(() => Number) @IsInt() @Min(1) page = 1,
    @Query('pageSize') @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20,
  ) {
    return this.auditService.findAll({
      action,
      username,
      packageName,
      page,
      pageSize,
    });
  }
}
