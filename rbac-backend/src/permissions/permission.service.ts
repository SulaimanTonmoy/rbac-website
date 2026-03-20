import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../entities/permission.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { UserPermission } from '../entities/user-permission.entity';

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(UserPermission)
    private userPermissionRepository: Repository<UserPermission>,
  ) {}

  async findAll(): Promise<Permission[]> {
    return this.permissionRepository.find({
      order: { module: 'ASC', name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Permission> {
    return this.permissionRepository.findOne({
      where: { id },
    });
  }

  async create(permissionData: Partial<Permission>): Promise<Permission> {
    const permission = this.permissionRepository.create(permissionData);
    return this.permissionRepository.save(permission);
  }

  async update(id: string, permissionData: Partial<Permission>): Promise<Permission> {
    await this.permissionRepository.update(id, permissionData);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    // Remove from role permissions first
    await this.rolePermissionRepository.delete({ permissionId: id });
    // Remove from user permissions first
    await this.userPermissionRepository.delete({ permissionId: id });
    // Then remove the permission
    await this.permissionRepository.delete(id);
  }

  async getPermissionsByModule(): Promise<Record<string, Permission[]>> {
    const permissions = await this.findAll();
    const modules: Record<string, Permission[]> = {};
    
    permissions.forEach(permission => {
      if (!modules[permission.module]) {
        modules[permission.module] = [];
      }
      modules[permission.module].push(permission);
    });
    
    return modules;
  }

  async getPermissionByName(name: string): Promise<Permission | null> {
    return this.permissionRepository.findOne({
      where: { name },
    });
  }
}
