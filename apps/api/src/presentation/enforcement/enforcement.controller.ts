import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  EnforcementService,
  type OverstayView,
  type PermitSearchResult,
} from '../../application/enforcement/enforcement.service';
import { CreateIncidentDto } from '../../application/dtos/incident.dto';
import { Incident } from '../../infrastructure/database/entities/incident.entity';
import { CurrentUser } from '../../infrastructure/auth/current-user.decorator';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import type { KeycloakJwtPayload } from '../../infrastructure/auth/jwt.strategy';
import { ROLES } from '../../infrastructure/auth/roles';
import { Roles } from '../../infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../infrastructure/auth/roles.guard';

@ApiTags('enforcement')
@ApiBearerAuth()
@Controller('enforcement')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROLES.DTF)
export class EnforcementController {
  constructor(private readonly enforcement: EnforcementService) {}

  @Get('overstays')
  @ApiOperation({
    summary: 'Permits past their exit date, sorted by days overdue',
  })
  overstays(): Promise<OverstayView[]> {
    return this.enforcement.overstays();
  }

  @Get('search')
  @ApiOperation({ summary: 'Search permits by ID or applicant name' })
  search(@Query('q') q?: string): Promise<PermitSearchResult[]> {
    return q && q.trim().length > 0
      ? this.enforcement.search(q.trim())
      : Promise.resolve([]);
  }

  @Get('incidents')
  @ApiOperation({ summary: 'List recent incident reports' })
  incidents(): Promise<Incident[]> {
    return this.enforcement.listIncidents();
  }

  @Post('incidents')
  @ApiOperation({ summary: 'File an incident report' })
  createIncident(
    @CurrentUser() user: KeycloakJwtPayload,
    @Body() dto: CreateIncidentDto,
  ): Promise<Incident> {
    return this.enforcement.createIncident(dto, user.sub);
  }
}
