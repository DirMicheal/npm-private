import { Controller, Get, Post, Body, Delete, Param, UseGuards, Request } from '@nestjs/common';
import { TokensService } from './tokens.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

class CreateTokenDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  expiresInDays?: number;
}

@Controller('tokens')
@UseGuards(JwtAuthGuard)
export class TokensController {
  constructor(private readonly tokensService: TokensService) {}

  @Post()
  create(@Request() req: any, @Body() createTokenDto: CreateTokenDto) {
    return this.tokensService.create(
      req.user.id,
      createTokenDto.name,
      createTokenDto.expiresInDays,
    );
  }

  @Get()
  findAll(@Request() req: any) {
    return this.tokensService.findAll(req.user.id);
  }

  @Delete(':id')
  remove(@Request() req: any, @Param('id') id: string) {
    return this.tokensService.remove(req.user.id, id);
  }
}
