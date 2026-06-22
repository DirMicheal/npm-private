import { Controller, Post, Body, UseGuards, Request, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { IsNotEmpty, IsString } from 'class-validator';
import { AuthenticatedRequest, LoginResponse } from '../types';

class LoginDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

class TokenLoginDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto): Promise<LoginResponse> {
    const user = await this.authService.validateUser(
      loginDto.username,
      loginDto.password,
    );
    return this.authService.login(user);
  }

  @Post('token-login')
  async tokenLogin(@Body() tokenLoginDto: TokenLoginDto): Promise<LoginResponse> {
    return this.authService.loginWithToken(tokenLoginDto.token);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Request() req: AuthenticatedRequest): { user: AuthenticatedRequest['user'] } {
    return {
      user: req.user,
    };
  }
}
