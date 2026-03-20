import { Injectable, UnauthorizedException, ConflictException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from '../entities/user.entity';
import { Permission } from '../entities/permission.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { UserPermission } from '../entities/user-permission.entity';
import { AuditLog, AuditAction } from '../entities/audit-log.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(UserPermission)
    private userPermissionRepository: Repository<UserPermission>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(createUserDto: any): Promise<any> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email }
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);

    await this.logAudit(savedUser.id, AuditAction.CREATE, {
      entityType: 'user',
      entityId: savedUser.id,
    });

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...result } = savedUser;
    return result;
  }

  async login(loginDto: any, ipAddress?: string, userAgent?: string): Promise<any> {
    const user = await this.userRepository.findOne({
      where: { email: loginDto.email },
      relations: ['roles', 'userPermissions', 'userPermissions.permission']
    });

    if (!user || user.status === UserStatus.BANNED) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException('Account suspended');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const permissions = await this.getUserPermissions(user.id);

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      permissions: permissions,
    };

    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    await this.logAudit(user.id, AuditAction.LOGIN, {
      ipAddress,
      userAgent,
    }, ipAddress, userAgent);

    const jwtSecret = this.configService.get('JWT_SECRET', 'your-super-secret-jwt-key-change-this-in-production');

    return {
      access_token: this.jwtService.sign(payload),
      refresh_token: this.jwtService.sign(payload, { expiresIn: '7d' }),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        permissions: permissions,
      },
    };
  }

  async refreshToken(refreshToken: string): Promise<any> {
    try {
      const decoded = this.jwtService.verify(refreshToken);
      const user = await this.userRepository.findOne({
        where: { id: decoded.sub }
      });

      if (!user) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const permissions = await this.getUserPermissions(user.id);

      const payload = {
        sub: user.id,
        email: user.email,
        role: user.role,
        permissions: permissions,
      };

      return {
        access_token: this.jwtService.sign(payload),
        refresh_token: this.jwtService.sign(payload, { expiresIn: '7d' }),
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async getUserPermissions(userId: string): Promise<string[]> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['roles']
    });

    if (!user) {
      return [];
    }

    const roleIds = user.roles.map(role => role.id);
    
    const rolePermissions = await this.rolePermissionRepository.find({
      where: { roleId: In(roleIds) },
      relations: ['permission']
    });

    const userPermissions = await this.userPermissionRepository.find({
      where: { userId },
      relations: ['permission']
    });

    const permissions = new Set<string>();
    
    rolePermissions.forEach(rp => {
      if (rp.permission.isActive) {
        permissions.add(rp.permission.name);
      }
    });

    userPermissions.forEach(up => {
      if (up.permission.isActive) {
        permissions.add(up.permission.name);
      }
    });

    return Array.from(permissions);
  }

  async logAudit(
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

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.userRepository.findOne({
      where: { email },
      relations: ['roles', 'userPermissions', 'userPermissions.permission']
    });

    if (user && await bcrypt.compare(password, user.password)) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }
}
