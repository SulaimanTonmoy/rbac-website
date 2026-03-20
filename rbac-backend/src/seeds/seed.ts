import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { User, UserRole, UserStatus } from '../entities/user.entity';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { UserPermission } from '../entities/user-permission.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  
  const userRepository = app.get('UserRepository') as Repository<User>;
  const roleRepository = app.get('RoleRepository') as Repository<Role>;
  const permissionRepository = app.get('PermissionRepository') as Repository<Permission>;
  const rolePermissionRepository = app.get('RolePermissionRepository') as Repository<RolePermission>;
  const userPermissionRepository = app.get('UserPermissionRepository') as Repository<UserPermission>;

  try {
    // Clear existing data
    await userPermissionRepository.clear();
    await rolePermissionRepository.clear();
    await userRepository.clear();
    await roleRepository.clear();
    await permissionRepository.clear();

    // Create permissions
    const permissions = [
      { name: 'view_dashboard', description: 'View dashboard', module: 'dashboard' },
      { name: 'view_users', description: 'View users', module: 'users' },
      { name: 'create_users', description: 'Create users', module: 'users' },
      { name: 'edit_users', description: 'Edit users', module: 'users' },
      { name: 'delete_users', description: 'Delete users', module: 'users' },
      { name: 'manage_users', description: 'Manage users (suspend/ban)', module: 'users' },
      { name: 'view_leads', description: 'View leads', module: 'leads' },
      { name: 'create_leads', description: 'Create leads', module: 'leads' },
      { name: 'edit_leads', description: 'Edit leads', module: 'leads' },
      { name: 'delete_leads', description: 'Delete leads', module: 'leads' },
      { name: 'view_tasks', description: 'View tasks', module: 'tasks' },
      { name: 'create_tasks', description: 'Create tasks', module: 'tasks' },
      { name: 'edit_tasks', description: 'Edit tasks', module: 'tasks' },
      { name: 'delete_tasks', description: 'Delete tasks', module: 'tasks' },
      { name: 'view_reports', description: 'View reports', module: 'reports' },
      { name: 'create_reports', description: 'Create reports', module: 'reports' },
      { name: 'view_audit_log', description: 'View audit log', module: 'audit' },
      { name: 'view_customer_portal', description: 'View customer portal', module: 'customer' },
      { name: 'view_settings', description: 'View settings', module: 'settings' },
      { name: 'manage_permissions', description: 'Manage permissions', module: 'permissions' },
    ];

    const createdPermissions = [];
    for (const perm of permissions) {
      const permission = permissionRepository.create(perm);
      const saved = await permissionRepository.save(permission);
      createdPermissions.push(saved);
    }

    // Create roles
    const adminRole = roleRepository.create({
      name: 'admin',
      description: 'System Administrator',
    });
    const savedAdminRole = await roleRepository.save(adminRole);

    const managerRole = roleRepository.create({
      name: 'manager',
      description: 'Manager',
    });
    const savedManagerRole = await roleRepository.save(managerRole);

    const agentRole = roleRepository.create({
      name: 'agent',
      description: 'Agent',
    });
    const savedAgentRole = await roleRepository.save(agentRole);

    const customerRole = roleRepository.create({
      name: 'customer',
      description: 'Customer',
    });
    const savedCustomerRole = await roleRepository.save(customerRole);

    // Assign permissions to roles
    // Admin gets all permissions
    for (const permission of createdPermissions) {
      const rolePermission = rolePermissionRepository.create({
        roleId: savedAdminRole.id,
        permissionId: permission.id,
      });
      await rolePermissionRepository.save(rolePermission);
    }

    // Manager permissions
    const managerPermissions = createdPermissions.filter(p => 
      !['manage_permissions', 'delete_users'].includes(p.name)
    );
    for (const permission of managerPermissions) {
      const rolePermission = rolePermissionRepository.create({
        roleId: savedManagerRole.id,
        permissionId: permission.id,
      });
      await rolePermissionRepository.save(rolePermission);
    }

    // Agent permissions
    const agentPermissions = createdPermissions.filter(p => 
      ['view_dashboard', 'view_leads', 'create_leads', 'edit_leads', 'view_tasks', 'create_tasks', 'edit_tasks'].includes(p.name)
    );
    for (const permission of agentPermissions) {
      const rolePermission = rolePermissionRepository.create({
        roleId: savedAgentRole.id,
        permissionId: permission.id,
      });
      await rolePermissionRepository.save(rolePermission);
    }

    // Customer permissions
    const customerPermissions = createdPermissions.filter(p => 
      ['view_customer_portal'].includes(p.name)
    );
    for (const permission of customerPermissions) {
      const rolePermission = rolePermissionRepository.create({
        roleId: savedCustomerRole.id,
        permissionId: permission.id,
      });
      await rolePermissionRepository.save(rolePermission);
    }

    // Create users
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = userRepository.create({
      email: 'admin@example.com',
      password: adminPassword,
      firstName: 'System',
      lastName: 'Administrator',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    });
    const savedAdmin = await userRepository.save(admin);

    const managerPassword = await bcrypt.hash('manager123', 10);
    const manager = userRepository.create({
      email: 'manager@example.com',
      password: managerPassword,
      firstName: 'John',
      lastName: 'Manager',
      role: UserRole.MANAGER,
      status: UserStatus.ACTIVE,
    });
    const savedManager = await userRepository.save(manager);

    const agentPassword = await bcrypt.hash('agent123', 10);
    const agent = userRepository.create({
      email: 'agent@example.com',
      password: agentPassword,
      firstName: 'Jane',
      lastName: 'Agent',
      role: UserRole.AGENT,
      status: UserStatus.ACTIVE,
    });
    const savedAgent = await userRepository.save(agent);

    const customerPassword = await bcrypt.hash('customer123', 10);
    const customer = userRepository.create({
      email: 'customer@example.com',
      password: customerPassword,
      firstName: 'Bob',
      lastName: 'Customer',
      role: UserRole.CUSTOMER,
      status: UserStatus.ACTIVE,
    });
    const savedCustomer = await userRepository.save(customer);

    console.log('Database seeded successfully!');
    console.log('Login credentials:');
    console.log('Admin: admin@example.com / admin123');
    console.log('Manager: manager@example.com / manager123');
    console.log('Agent: agent@example.com / agent123');
    console.log('Customer: customer@example.com / customer123');

  } catch (error) {
    console.error('Seeding failed:', error);
  } finally {
    await app.close();
  }
}

seed();
