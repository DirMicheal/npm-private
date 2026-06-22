import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { PackagesService } from './packages.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { IsString, IsOptional, IsBoolean, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

class CreatePackageDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;
}

class UpdatePackageDto {
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;
}

class SetTagDto {
  @IsString()
  tag: string;

  @IsString()
  version: string;
}

class AddMaintainerDto {
  @IsString()
  username: string;

  @IsOptional()
  @IsString()
  role?: string;
}

@Controller('packages')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PackagesController {
  constructor(private readonly packagesService: PackagesService) {}

  @Get()
  findAll(
    @Query('page') @Type(() => Number) @IsInt() @Min(1) page = 1,
    @Query('pageSize') @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20,
    @Query('keyword') keyword?: string,
  ) {
    return this.packagesService.findAll(page, pageSize, keyword);
  }

  @Post()
  @Roles('admin')
  create(@Body() createPackageDto: CreatePackageDto) {
    return this.packagesService.create(
      createPackageDto.name,
      createPackageDto.description,
      createPackageDto.isPrivate ?? true,
    );
  }

  @Get(':name')
  findOne(@Param('name') name: string) {
    return this.packagesService.findOne(name);
  }

  @Patch(':name')
  @Roles('admin')
  update(@Param('name') name: string, @Body() updatePackageDto: UpdatePackageDto) {
    return this.packagesService.update(name, updatePackageDto);
  }

  @Delete(':name')
  @Roles('admin')
  remove(@Param('name') name: string) {
    return this.packagesService.remove(name);
  }

  @Get(':name/versions')
  getVersions(@Param('name') name: string) {
    return this.packagesService.getVersions(name);
  }

  @Get(':name/tags')
  getTags(@Param('name') name: string) {
    return this.packagesService.getTags(name);
  }

  @Post(':name/tags')
  @Roles('admin')
  setTag(@Param('name') name: string, @Body() setTagDto: SetTagDto) {
    return this.packagesService.setTag(name, setTagDto.tag, setTagDto.version);
  }

  @Delete(':name/tags/:tag')
  @Roles('admin')
  deleteTag(@Param('name') name: string, @Param('tag') tag: string) {
    return this.packagesService.deleteTag(name, tag);
  }

  @Get(':name/maintainers')
  getMaintainers(@Param('name') name: string) {
    return this.packagesService.getMaintainers(name);
  }

  @Post(':name/maintainers')
  @Roles('admin')
  addMaintainer(@Param('name') name: string, @Body() dto: AddMaintainerDto) {
    return this.packagesService.addMaintainer(name, dto.username, dto.role);
  }

  @Delete(':name/maintainers/:username')
  @Roles('admin')
  removeMaintainer(@Param('name') name: string, @Param('username') username: string) {
    return this.packagesService.removeMaintainer(name, username);
  }
}
