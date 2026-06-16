import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { DocumentCategory } from '../../infrastructure/database/entities/permit.entity';
import { BulkApproveDto } from '../../application/dtos/bulk-approve.dto';
import { CreatePermitDto } from '../../application/dtos/create-permit.dto';
import { ListPermitsQueryDto } from '../../application/dtos/list-permits-query.dto';
import { PaginationQueryDto } from '../../application/dtos/pagination-query.dto';
import { PoliceVerificationDto } from '../../application/dtos/police-verification.dto';
import { ReviewPermitDto } from '../../application/dtos/review-permit.dto';
import {
  PermitsService,
  type PaginatedPermits,
  type PermitDetailResponse,
  type PermitResponse,
  type PermitStats,
} from '../../application/permits/permits.service';
import { CurrentUser } from '../../infrastructure/auth/current-user.decorator';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import type { KeycloakJwtPayload } from '../../infrastructure/auth/jwt.strategy';
import { ADMIN_ROLES, ROLES } from '../../infrastructure/auth/roles';
import { Roles } from '../../infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../infrastructure/auth/roles.guard';

@ApiTags('permits')
@ApiBearerAuth()
@Controller('permits')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PermitsController {
  constructor(private readonly permits: PermitsService) {}

  /* ----------------------------- Citizen ----------------------------- */

  @Post()
  @ApiOperation({ summary: 'Submit a new Inner Line Permit application' })
  @ApiCreatedResponse({ description: 'The created permit (Aadhaar masked).' })
  create(
    @CurrentUser() user: KeycloakJwtPayload,
    @Body() dto: CreatePermitDto,
  ): Promise<PermitResponse> {
    return this.permits.create(user.sub, dto);
  }

  @Get('my-applications')
  @ApiOperation({ summary: "List the current user's applications (paginated)" })
  findMyApplications(
    @CurrentUser() user: KeycloakJwtPayload,
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedPermits> {
    return this.permits.findByUserPaginated(user.sub, query.page, query.limit);
  }

  /* ------------------------------ Admin ------------------------------ */

  @Get('stats')
  @Roles(...ADMIN_ROLES)
  @ApiOperation({ summary: 'Application summary counts (officials only)' })
  getStats(): Promise<PermitStats> {
    return this.permits.getStats();
  }

  @Get()
  @Roles(...ADMIN_ROLES)
  @ApiOperation({
    summary: 'List all applications with filters (officials only)',
  })
  findAll(@Query() query: ListPermitsQueryDto): Promise<PaginatedPermits> {
    return this.permits.findAll(query);
  }

  @Patch(':id/review')
  @Roles(ROLES.DESK_OFFICER, ROLES.SUPERVISOR, ROLES.DEPT_ADMIN)
  @ApiOperation({ summary: 'Review an application (mark/approve/reject)' })
  review(
    @CurrentUser() user: KeycloakJwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewPermitDto,
  ): Promise<PermitDetailResponse> {
    return this.permits.review(id, user.sub, dto);
  }

  @Post('bulk-approve')
  @Roles(ROLES.SUPERVISOR, ROLES.DEPT_ADMIN)
  @ApiOperation({ summary: 'Approve multiple applications at once' })
  bulkApprove(
    @CurrentUser() user: KeycloakJwtPayload,
    @Body() dto: BulkApproveDto,
  ): Promise<{ approved: number }> {
    return this.permits.bulkApprove(dto.ids, user.sub, dto.remarks);
  }

  /* ------------------------- Police verification ---------------------- */

  @Get('police-queue')
  @Roles(ROLES.POLICE)
  @ApiOperation({ summary: 'Applications pending police verification' })
  policeQueue(@Query() query: PaginationQueryDto): Promise<PaginatedPermits> {
    return this.permits.policeQueue(query.page, query.limit);
  }

  @Patch(':id/police')
  @Roles(ROLES.POLICE)
  @ApiOperation({ summary: 'Submit police verification (clear/flag/reject)' })
  policeVerify(
    @CurrentUser() user: KeycloakJwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PoliceVerificationDto,
  ): Promise<PermitDetailResponse> {
    return this.permits.policeVerify(id, user.sub, dto);
  }

  /* ---------------------------- Documents ----------------------------- */

  @Post(':id/documents')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a document for a permit (owner only)' })
  uploadDocument(
    @CurrentUser() user: KeycloakJwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('category') category: string,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<PermitDetailResponse> {
    if (!file) throw new BadRequestException('A file is required');
    const allowed = ['passport', 'photo', 'supporting'];
    if (!allowed.includes(category)) {
      throw new BadRequestException('Invalid document category');
    }
    return this.permits.addDocument(
      user.sub,
      id,
      category as DocumentCategory,
      file,
    );
  }

  @Get(':id/documents/:docId/url')
  @ApiOperation({ summary: 'Presigned URL to view/download a document' })
  documentUrl(
    @CurrentUser() user: KeycloakJwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('docId') docId: string,
  ): Promise<{ url: string }> {
    const roles = user.realm_access?.roles ?? [];
    const isOfficial = roles.some(
      (role) =>
        (ADMIN_ROLES as string[]).includes(role) || role === ROLES.POLICE,
    );
    return this.permits.getDocumentUrl(user.sub, id, docId, isOfficial);
  }

  /* ------------------------------ Detail ------------------------------ */

  @Get(':id')
  @ApiOperation({ summary: 'Get an application with its status timeline' })
  @ApiOkResponse({ description: 'Permit detail including status history.' })
  findOne(
    @CurrentUser() user: KeycloakJwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PermitDetailResponse> {
    const roles = user.realm_access?.roles ?? [];
    const isOfficial = roles.some(
      (role) =>
        (ADMIN_ROLES as string[]).includes(role) || role === ROLES.POLICE,
    );
    return this.permits.findForViewer(user.sub, id, isOfficial);
  }
}
