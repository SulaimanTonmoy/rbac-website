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
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Permissions } from '../auth/permissions.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @Permissions('create_users')
  create(@Body() createUserDto: any, @Request() req: any) {
    return this.userService.create(createUserDto, req.user.userId);
  }

  @Get()
  @Permissions('view_users')
  findAll() {
    return this.userService.findAll();
  }

  @Get(':id')
  @Permissions('view_users')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @Permissions('edit_users')
  update(@Param('id') id: string, @Body() updateUserDto: any, @Request() req: any) {
    return this.userService.update(id, updateUserDto, req.user.userId);
  }

  @Delete(':id')
  @Permissions('delete_users')
  remove(@Param('id') id: string, @Request() req: any) {
    return this.userService.remove(id, req.user.userId);
  }

  @Post(':id/suspend')
  @Permissions('manage_users')
  suspend(@Param('id') id: string, @Request() req: any) {
    return this.userService.suspendUser(id, req.user.userId);
  }

  @Post(':id/ban')
  @Permissions('manage_users')
  ban(@Param('id') id: string, @Request() req: any) {
    return this.userService.banUser(id, req.user.userId);
  }

  @Post(':id/activate')
  @Permissions('manage_users')
  activate(@Param('id') id: string, @Request() req: any) {
    return this.userService.activateUser(id, req.user.userId);
  }

  @Post(':id/permissions/:permissionId')
  @Permissions('manage_permissions')
  grantPermission(
    @Param('id') userId: string,
    @Param('permissionId') permissionId: string,
    @Request() req: any
  ) {
    return this.userService.grantPermission(userId, permissionId, req.user.userId);
  }

  @Delete(':id/permissions/:permissionId')
  @Permissions('manage_permissions')
  revokePermission(
    @Param('id') userId: string,
    @Param('permissionId') permissionId: string,
    @Request() req: any
  ) {
    return this.userService.revokePermission(userId, permissionId, req.user.userId);
  }

  @Get(':id/permissions')
  @Permissions('view_users')
  getUserPermissions(@Param('id') userId: string) {
    return this.userService.getUserPermissions(userId);
  }
}
