import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  PermitsService,
  type PermitVerification,
} from '../../application/permits/permits.service';

/** Public (unauthenticated) endpoints used by QR-code permit verification. */
@ApiTags('permits')
@Controller('permits')
export class PermitsPublicController {
  constructor(private readonly permits: PermitsService) {}

  @Get(':id/verify')
  @ApiOperation({ summary: 'Public permit validity check (QR scan target)' })
  @ApiOkResponse({ description: 'Minimal permit validity information.' })
  verify(@Param('id', ParseUUIDPipe) id: string): Promise<PermitVerification> {
    return this.permits.getPublicVerification(id);
  }
}
