import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Permissions } from '../auth/permissions.decorator';

@Controller('audit-log')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Permissions('view_audit_log')
  async findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('action') action?: string,
  ) {
    return this.auditService.findAll(
      parseInt(page),
      parseInt(limit),
      action,
    );
  }

  @Get('stats')
  @Permissions('view_audit_log')
  getStats() {
    return this.auditService.getAuditStats();
  }

  @Get(':id')
  @Permissions('view_audit_log')
  findOne(@Param('id') id: string) {
    return this.auditService.findOne(id);
  }

  @Get('user/:userId')
  @Permissions('view_audit_log')
  findByUser(
    @Param('userId') userId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
  ) {
    return this.auditService.findByUserId(
      userId,
      parseInt(page),
      parseInt(limit),
    );
  }
}
