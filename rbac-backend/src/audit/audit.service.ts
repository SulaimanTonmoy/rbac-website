import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async findAll(page: number = 1, limit: number = 20, action?: string): Promise<{ logs: AuditLog[], totalPages: number }> {
    const skip = (page - 1) * limit;
    
    const queryBuilder = this.auditLogRepository
      .createQueryBuilder('auditLog')
      .leftJoinAndSelect('auditLog.user', 'user')
      .orderBy('auditLog.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    if (action) {
      queryBuilder.andWhere('auditLog.action = :action', { action });
    }

    const [logs, total] = await queryBuilder.getManyAndCount();
    
    return {
      logs,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<AuditLog> {
    return this.auditLogRepository.findOne({
      where: { id },
      relations: ['user'],
    });
  }

  async findByUserId(userId: string, page: number = 1, limit: number = 20): Promise<{ logs: AuditLog[], totalPages: number }> {
    const skip = (page - 1) * limit;
    
    const [logs, total] = await this.auditLogRepository.findAndCount({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });
    
    return {
      logs,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getAuditStats(): Promise<any> {
    const totalLogs = await this.auditLogRepository.count();
    
    const actionStats = await this.auditLogRepository
      .createQueryBuilder('auditLog')
      .select('auditLog.action', 'action')
      .addSelect('COUNT(*)', 'count')
      .groupBy('auditLog.action')
      .getRawMany();

    const recentLogs = await this.auditLogRepository.find({
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: 10,
    });

    return {
      totalLogs,
      actionStats,
      recentLogs,
    };
  }
}
