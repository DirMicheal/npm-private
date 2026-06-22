import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { IsString, IsEmail, IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { User, CreateUserInput, UpdateUserInput } from '@npm-private/storage';

class CreateUserDto implements CreateUserInput {
  @IsString()
  username: string;

  @IsString()
  password: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsEnum(['admin', 'user', 'guest'])
  role?: 'admin' | 'user' | 'guest';
}

class UpdateUserDto implements UpdateUserInput {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsEnum(['admin', 'user', 'guest'])
  role?: 'admin' | 'user' | 'guest';

  @IsOptional()
  isActive?: boolean;
}

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles('admin')
  async create(@Body() createUserDto: CreateUserDto): Promise<User> {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Roles('admin')
  findAll(
    @Query('page') @Type(() => Number) @IsInt() @Min(1) page = 1,
    @Query('pageSize') @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20,
  ): { users: User[]; total: number } {
    return this.usersService.findAll(page, pageSize);
  }

  @Get(':id')
  @Roles('admin')
  findOne(@Param('id') id: string): User {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Roles('admin')
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto): Promise<User> {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string): void {
    return this.usersService.remove(id);
  }
}
