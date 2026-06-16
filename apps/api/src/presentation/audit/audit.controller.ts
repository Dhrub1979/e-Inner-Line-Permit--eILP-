import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuditService,
  type AuditTrail,
  type ChainVerification,
} from '../../application/audit/audit.service';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import { ADMIN_ROLES } from '../../infrastructure/auth/roles';
import { Roles } from '../../infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../infrastructure/auth/roles.guard';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ADMIN_ROLES)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get('permit/:id')
  @ApiOperation({
    summary: 'Tamper-evident audit trail (hash chain) for a permit',
  })
  trail(@Param('id', ParseUUIDPipe) id: string): Promise<AuditTrail> {
    return this.audit.trail(id);
  }

  @Get('permit/:id/verify')
  @ApiOperation({ summary: 'Verify the permit chain integrity' })
  verify(@Param('id', ParseUUIDPipe) id: string): Promise<ChainVerification> {
    return this.audit.verify(id);
  }
}
