import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CreatePermitDto } from '../../application/dtos/create-permit.dto';
import { PaginationQueryDto } from '../../application/dtos/pagination-query.dto';
import {
  PermitsService,
  type PaginatedPermits,
  type PermitDetailResponse,
  type PermitResponse,
} from '../../application/permits/permits.service';
import { CurrentUser } from '../../infrastructure/auth/current-user.decorator';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import type { KeycloakJwtPayload } from '../../infrastructure/auth/jwt.strategy';

@ApiTags('permits')
@ApiBearerAuth()
@Controller('permits')
@UseGuards(JwtAuthGuard)
export class PermitsController {
  constructor(private readonly permits: PermitsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a new Inner Line Permit application' })
  @ApiCreatedResponse({ description: 'The created permit (Aadhaar masked).' })
  create(
    @CurrentUser() user: KeycloakJwtPayload,
    @Body() dto: CreatePermitDto,
  ): Promise<PermitResponse> {
    return this.permits.create(user.sub, dto);
  }

  // NOTE: static routes are declared before the ":id" param route.
  @Get('my-applications')
  @ApiOperation({ summary: "List the current user's applications (paginated)" })
  @ApiOkResponse({ description: 'Paginated list of the user permits.' })
  findMyApplications(
    @CurrentUser() user: KeycloakJwtPayload,
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedPermits> {
    return this.permits.findByUserPaginated(user.sub, query.page, query.limit);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a single application with its status timeline',
  })
  @ApiOkResponse({ description: 'Permit detail including status history.' })
  findOne(
    @CurrentUser() user: KeycloakJwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PermitDetailResponse> {
    return this.permits.findOneForUser(user.sub, id);
  }
}
