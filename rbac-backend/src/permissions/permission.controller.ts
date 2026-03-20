import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PermissionService } from './permission.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Permissions } from '../auth/permissions.decorator';

@Controller('permissions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get()
  @Permissions('manage_permissions')
  findAll() {
    return this.permissionService.findAll();
  }

  @Get('by-module')
  @Permissions('manage_permissions')
  getPermissionsByModule() {
    return this.permissionService.getPermissionsByModule();
  }

  @Get(':id')
  @Permissions('manage_permissions')
  findOne(@Param('id') id: string) {
    return this.permissionService.findOne(id);
  }

  @Post()
  @Permissions('manage_permissions')
  create(@Body() createPermissionDto: any) {
    return this.permissionService.create(createPermissionDto);
  }

  @Patch(':id')
  @Permissions('manage_permissions')
  update(@Param('id') id: string, @Body() updatePermissionDto: any) {
    return this.permissionService.update(id, updatePermissionDto);
  }

  @Delete(':id')
  @Permissions('manage_permissions')
  remove(@Param('id') id: string) {
    return this.permissionService.remove(id);
  }
}
