import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  GateService,
  type GateEventView,
  type GateScanResult,
} from '../../application/gate/gate.service';
import { GateScanDto } from '../../application/dtos/gate-scan.dto';
import { CurrentUser } from '../../infrastructure/auth/current-user.decorator';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import type { KeycloakJwtPayload } from '../../infrastructure/auth/jwt.strategy';
import { ROLES } from '../../infrastructure/auth/roles';
import { Roles } from '../../infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../infrastructure/auth/roles.guard';

@ApiTags('gate')
@ApiBearerAuth()
@Controller('gate')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROLES.GATE)
export class GateController {
  constructor(private readonly gate: GateService) {}

  @Post('scan')
  @ApiOperation({ summary: 'Record a gate scan and get GO/STOP decision' })
  scan(
    @CurrentUser() user: KeycloakJwtPayload,
    @Body() dto: GateScanDto,
  ): Promise<GateScanResult> {
    return this.gate.scan(dto, user.sub);
  }

  @Get('events')
  @ApiOperation({ summary: 'Last 20 gate scans' })
  events(): Promise<GateEventView[]> {
    return this.gate.recentEvents(20);
  }

  @Get('events/:permitId')
  @ApiOperation({ summary: 'Entry/exit timeline for a permit' })
  byPermit(
    @Param('permitId', ParseUUIDPipe) permitId: string,
  ): Promise<GateEventView[]> {
    return this.gate.eventsForPermit(permitId);
  }
}
