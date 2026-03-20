import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole, UserStatus } from '../entities/user.entity';
import { Permission } from '../entities/permission.entity';
import { UserPermission } from '../entities/user-permission.entity';
import { AuditLog, AuditAction } from '../entities/audit-log.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(UserPermission)
    private userPermissionRepository: Repository<UserPermission>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async create(createUserDto: any, creatorId: string): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email }
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);

    await this.logAudit(creatorId, AuditAction.CREATE, {
      entityType: 'user',
      entityId: savedUser.id,
      targetUser: savedUser.email,
    });

    const { password, ...result } = savedUser;
    return result as User;
  }

  async findAll(): Promise<User[]> {
    return this.userRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['userPermissions', 'userPermissions.permission'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, updateUserDto: any, updaterId: string): Promise<User> {
    const user = await this.findOne(id);

    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    Object.assign(user, updateUserDto);
    const updatedUser = await this.userRepository.save(user);

    await this.logAudit(updaterId, AuditAction.UPDATE, {
      entityType: 'user',
      entityId: user.id,
      targetUser: user.email,
      changes: updateUserDto,
    });

    const { password, ...result } = updatedUser;
    return result as User;
  }

  async remove(id: string, removerId: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.remove(user);

    await this.logAudit(removerId, AuditAction.DELETE, {
      entityType: 'user',
      entityId: user.id,
      targetUser: user.email,
    });
  }

  async suspendUser(id: string, suspenderId: string): Promise<User> {
    const user = await this.findOne(id);
    user.status = UserStatus.SUSPENDED;
    const updatedUser = await this.userRepository.save(user);

    await this.logAudit(suspenderId, AuditAction.USER_SUSPEND, {
      entityType: 'user',
      entityId: user.id,
      targetUser: user.email,
    });

    const { password, ...result } = updatedUser;
    return result as User;
  }

  async banUser(id: string, bannerId: string): Promise<User> {
    const user = await this.findOne(id);
    user.status = UserStatus.BANNED;
    const updatedUser = await this.userRepository.save(user);

    await this.logAudit(bannerId, AuditAction.USER_BAN, {
      entityType: 'user',
      entityId: user.id,
      targetUser: user.email,
    });

    const { password, ...result } = updatedUser;
    return result as User;
  }

  async activateUser(id: string, activatorId: string): Promise<User> {
    const user = await this.findOne(id);
    user.status = UserStatus.ACTIVE;
    const updatedUser = await this.userRepository.save(user);

    await this.logAudit(activatorId, AuditAction.USER_ACTIVATE, {
      entityType: 'user',
      entityId: user.id,
      targetUser: user.email,
    });

    const { password, ...result } = updatedUser;
    return result as User;
  }

  async grantPermission(userId: string, permissionId: string, granterId: string): Promise<void> {
    const user = await this.findOne(userId);
    const permission = await this.permissionRepository.findOne({
      where: { id: permissionId },
    });

    if (!permission) {
      throw new NotFoundException('Permission not found');
    }

    // Check if granter has this permission (grant ceiling enforcement)
    const granterPermissions = await this.getUserPermissions(granterId);
    if (!granterPermissions.includes(permission.name)) {
      throw new ForbiddenException('You cannot grant a permission you do not have');
    }

    const existingUserPermission = await this.userPermissionRepository.findOne({
      where: { userId, permissionId },
    });

    if (existingUserPermission) {
      return; // Permission already granted
    }

    const userPermission = this.userPermissionRepository.create({
      userId,
      permissionId,
    });

    await this.userPermissionRepository.save(userPermission);

    await this.logAudit(granterId, AuditAction.PERMISSION_GRANT, {
      entityType: 'user_permission',
      userId,
      permissionId,
      permissionName: permission.name,
      targetUser: user.email,
    });
  }

  async revokePermission(userId: string, permissionId: string, revokerId: string): Promise<void> {
    const user = await this.findOne(userId);
    const permission = await this.permissionRepository.findOne({
      where: { id: permissionId },
    });

    if (!permission) {
      throw new NotFoundException('Permission not found');
    }

    const userPermission = await this.userPermissionRepository.findOne({
      where: { userId, permissionId },
    });

    if (!userPermission) {
      return; // Permission not granted
    }

    await this.userPermissionRepository.remove(userPermission);

    await this.logAudit(revokerId, AuditAction.PERMISSION_REVOKE, {
      entityType: 'user_permission',
      userId,
      permissionId,
      permissionName: permission.name,
      targetUser: user.email,
    });
  }

  async getUserPermissions(userId: string): Promise<string[]> {
    const userPermissions = await this.userPermissionRepository.find({
      where: { userId },
      relations: ['permission'],
    });

    return userPermissions
      .filter(up => up.permission.isActive)
      .map(up => up.permission.name);
  }

  private async logAudit(
    userId: string,
    action: AuditAction,
    metadata?: any,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    const auditLog = this.auditLogRepository.create({
      userId,
      action,
      metadata,
      ipAddress,
      userAgent,
    });

    await this.auditLogRepository.save(auditLog);
  }
}
