import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AnalyticsService,
  type AnalyticsSummary,
  type CountRow,
  type OverstayRow,
} from '../../application/analytics/analytics.service';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import { ADMIN_ROLES } from '../../infrastructure/auth/roles';
import { Roles } from '../../infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../infrastructure/auth/roles.guard';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ADMIN_ROLES)
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Command-centre KPI summary' })
  summary(): Promise<AnalyticsSummary> {
    return this.analytics.summary();
  }

  @Get('applications-by-day')
  applicationsByDay(@Query('days') days?: string): Promise<CountRow[]> {
    return this.analytics.applicationsByDay(days ? Number(days) : 30);
  }

  @Get('monthly')
  monthly(@Query('months') months?: string): Promise<CountRow[]> {
    return this.analytics.monthly(months ? Number(months) : 12);
  }

  @Get('status-breakdown')
  statusBreakdown(): Promise<CountRow[]> {
    return this.analytics.statusBreakdown();
  }

  @Get('top-gates')
  topGates(@Query('limit') limit?: string): Promise<CountRow[]> {
    return this.analytics.topGates(limit ? Number(limit) : 10);
  }

  @Get('origins')
  origins(): Promise<CountRow[]> {
    return this.analytics.origins();
  }

  @Get('overstays')
  overstays(): Promise<OverstayRow[]> {
    return this.analytics.overstayList();
  }

  @Get('recent-events')
  recentEvents(@Query('limit') limit?: string) {
    return this.analytics.recentEvents(limit ? Number(limit) : 10);
  }
}
