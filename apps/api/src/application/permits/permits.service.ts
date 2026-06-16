import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  Permit,
  PermitStatus,
  type DocumentCategory,
  type PermitDocument,
  type SponsorDetails,
  type StatusHistoryEntry,
  type TravelDetails,
} from '../../infrastructure/database/entities/permit.entity';
import { StorageService } from '../../infrastructure/storage/storage.service';
import type { CreatePermitDto } from '../dtos/create-permit.dto';
import type { ListPermitsQueryDto } from '../dtos/list-permits-query.dto';
import {
  PoliceResult,
  type PoliceVerificationDto,
} from '../dtos/police-verification.dto';
import {
  ReviewDecision,
  type ReviewPermitDto,
} from '../dtos/review-permit.dto';

export interface PermitResponse {
  id: string;
  userId: string;
  applicantName: string;
  dob: string;
  gender: string;
  nationality: string;
  aadhaarLast4: string;
  travelDetails: TravelDetails;
  sponsorDetails: SponsorDetails;
  status: PermitStatus;
  watchlistHit: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DocumentResponse {
  id: string;
  category: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt: string;
}

export interface PermitDetailResponse extends PermitResponse {
  statusHistory: StatusHistoryEntry[];
  documents: DocumentResponse[];
}

export interface PermitVerification {
  id: string;
  applicantName: string;
  status: PermitStatus;
  valid: boolean;
  validFrom: string;
  validTo: string;
  entryGate: string;
}

export interface PaginatedPermits {
  data: PermitResponse[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface PermitStats {
  totalToday: number;
  pendingReview: number;
  approved: number;
  rejected: number;
}

// Mock CCTNS watchlist (substring match on applicant name, case-insensitive).
const WATCHLIST = ['suspect', 'wanted', 'flagged', 'absconder'];

@Injectable()
export class PermitsService {
  constructor(
    @InjectRepository(Permit)
    private readonly permits: Repository<Permit>,
    private readonly storage: StorageService,
  ) {}

  /* ------------------------------ Citizen ------------------------------ */

  async create(userId: string, dto: CreatePermitDto): Promise<PermitResponse> {
    const permit = this.permits.create({
      userId,
      applicantName: dto.applicantName,
      dob: dto.dob,
      gender: dto.gender,
      nationality: dto.nationality,
      aadhaarNumber: dto.aadhaarNumber,
      travelDetails: dto.travelDetails,
      sponsorDetails: dto.sponsorDetails,
      status: PermitStatus.SUBMITTED,
      statusHistory: [
        {
          status: PermitStatus.SUBMITTED,
          timestamp: new Date().toISOString(),
          note: 'Application submitted',
        },
      ],
    });
    return this.toResponse(await this.permits.save(permit));
  }

  async findByUserPaginated(
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedPermits> {
    const [records, total] = await this.permits.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return this.paginate(records, total, page, limit);
  }

  /** Detail view: citizens see only their own; officials see any. */
  async findForViewer(
    userId: string,
    id: string,
    isOfficial: boolean,
  ): Promise<PermitDetailResponse> {
    const permit = await this.permits.findOne({
      where: isOfficial ? { id } : { id, userId },
    });
    if (!permit) throw new NotFoundException('Permit application not found');
    return this.toDetail(permit);
  }

  /* ------------------------------- Admin ------------------------------- */

  async findAll(query: ListPermitsQueryDto): Promise<PaginatedPermits> {
    const { page, limit, status, gate, nationality, fromDate, toDate } = query;
    const qb = this.permits.createQueryBuilder('p');
    if (status) qb.andWhere('p.status = :status', { status });
    if (nationality)
      qb.andWhere('p.nationality = :nationality', { nationality });
    if (gate) qb.andWhere(`p."travelDetails"->>'entryGate' = :gate`, { gate });
    if (fromDate) qb.andWhere('p."createdAt" >= :fromDate', { fromDate });
    if (toDate) qb.andWhere('p."createdAt" <= :toDate', { toDate });
    qb.orderBy('p.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    const [records, total] = await qb.getManyAndCount();
    return this.paginate(records, total, page, limit);
  }

  async getStats(): Promise<PermitStats> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [totalToday, pendingReview, approved, rejected] = await Promise.all([
      this.permits
        .createQueryBuilder('p')
        .where('p."createdAt" >= :start', { start: startOfToday.toISOString() })
        .getCount(),
      this.permits.count({
        where: [
          { status: PermitStatus.SUBMITTED },
          { status: PermitStatus.UNDER_REVIEW },
          { status: PermitStatus.POLICE_VERIFIED },
        ],
      }),
      this.permits.count({
        where: [
          { status: PermitStatus.APPROVED },
          { status: PermitStatus.ACTIVE },
        ],
      }),
      this.permits.count({ where: { status: PermitStatus.REJECTED } }),
    ]);

    return { totalToday, pendingReview, approved, rejected };
  }

  async review(
    id: string,
    actor: string,
    dto: ReviewPermitDto,
  ): Promise<PermitDetailResponse> {
    const permit = await this.getOrThrow(id);

    switch (dto.decision) {
      case ReviewDecision.MARK_UNDER_REVIEW:
        this.transition(
          permit,
          PermitStatus.UNDER_REVIEW,
          dto.remarks ?? 'Marked under review',
          actor,
        );
        break;
      case ReviewDecision.APPROVE:
        this.transition(
          permit,
          PermitStatus.APPROVED,
          dto.remarks ?? 'Application approved',
          actor,
        );
        break;
      case ReviewDecision.REJECT:
        if (!dto.remarks) {
          throw new BadRequestException('Remarks are required to reject');
        }
        this.transition(permit, PermitStatus.REJECTED, dto.remarks, actor);
        break;
    }

    const saved = await this.permits.save(permit);
    return this.toDetail(saved);
  }

  async policeVerify(
    id: string,
    actor: string,
    dto: PoliceVerificationDto,
  ): Promise<PermitDetailResponse> {
    const permit = await this.getOrThrow(id);
    permit.watchlistHit = this.checkWatchlist(permit.applicantName);

    switch (dto.result) {
      case PoliceResult.CLEAR:
        this.transition(
          permit,
          PermitStatus.POLICE_VERIFIED,
          `Police cleared: ${dto.remarks}`,
          actor,
        );
        break;
      case PoliceResult.FLAG:
        permit.watchlistHit = true;
        this.transition(
          permit,
          PermitStatus.UNDER_REVIEW,
          `Flagged by police: ${dto.remarks}`,
          actor,
        );
        break;
      case PoliceResult.REJECT:
        this.transition(
          permit,
          PermitStatus.REJECTED,
          `Rejected by police: ${dto.remarks}`,
          actor,
        );
        break;
    }

    const saved = await this.permits.save(permit);
    return this.toDetail(saved);
  }

  async policeQueue(page: number, limit: number): Promise<PaginatedPermits> {
    const [records, total] = await this.permits.findAndCount({
      where: { status: PermitStatus.UNDER_REVIEW },
      order: { createdAt: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return this.paginate(records, total, page, limit);
  }

  async bulkApprove(
    ids: string[],
    actor: string,
    remarks?: string,
  ): Promise<{ approved: number }> {
    const permits = await this.permits.find({ where: { id: In(ids) } });
    for (const permit of permits) {
      this.transition(
        permit,
        PermitStatus.APPROVED,
        remarks ?? 'Bulk approved',
        actor,
      );
    }
    await this.permits.save(permits);
    return { approved: permits.length };
  }

  /* ------------------------- Documents / verify ----------------------- */

  async addDocument(
    userId: string,
    id: string,
    category: DocumentCategory,
    file: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
      size: number;
    },
  ): Promise<PermitDetailResponse> {
    const permit = await this.permits.findOne({ where: { id, userId } });
    if (!permit) throw new NotFoundException('Permit application not found');

    const docId = randomUUID();
    const safeName = file.originalname.replace(/[^\w.-]/g, '_');
    const objectKey = `permits/${id}/${category}/${docId}-${safeName}`;
    await this.storage.upload(objectKey, file.buffer, file.mimetype);

    const document: PermitDocument = {
      id: docId,
      category,
      objectKey,
      fileName: file.originalname,
      contentType: file.mimetype,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    };
    permit.documents = [...(permit.documents ?? []), document];
    return this.toDetail(await this.permits.save(permit));
  }

  async getDocumentUrl(
    userId: string,
    id: string,
    docId: string,
    isOfficial: boolean,
  ): Promise<{ url: string }> {
    const permit = await this.permits.findOne({
      where: isOfficial ? { id } : { id, userId },
    });
    if (!permit) throw new NotFoundException('Permit application not found');
    const document = (permit.documents ?? []).find((d) => d.id === docId);
    if (!document) throw new NotFoundException('Document not found');
    return { url: await this.storage.getPresignedUrl(document.objectKey, 300) };
  }

  /** Public, minimal validity info for QR scan verification. */
  async getPublicVerification(id: string): Promise<PermitVerification> {
    const permit = await this.permits.findOne({ where: { id } });
    if (!permit) throw new NotFoundException('Permit not found');
    const now = new Date();
    const notExpired =
      now <= new Date(`${permit.travelDetails.exitDate}T23:59:59`);
    const valid =
      (permit.status === PermitStatus.APPROVED ||
        permit.status === PermitStatus.ACTIVE) &&
      notExpired;
    return {
      id: permit.id,
      applicantName: permit.applicantName,
      status: permit.status,
      valid,
      validFrom: permit.travelDetails.entryDate,
      validTo: permit.travelDetails.exitDate,
      entryGate: permit.travelDetails.entryGate,
    };
  }

  /* ------------------------------ Helpers ------------------------------ */

  private toDetail(permit: Permit): PermitDetailResponse {
    return {
      ...this.toResponse(permit),
      statusHistory: this.buildHistory(permit),
      documents: (permit.documents ?? []).map((d) => ({
        id: d.id,
        category: d.category,
        fileName: d.fileName,
        contentType: d.contentType,
        size: d.size,
        uploadedAt: d.uploadedAt,
      })),
    };
  }

  private async getOrThrow(id: string): Promise<Permit> {
    const permit = await this.permits.findOne({ where: { id } });
    if (!permit) throw new NotFoundException('Permit application not found');
    return permit;
  }

  private transition(
    permit: Permit,
    status: PermitStatus,
    note: string,
    actor: string,
  ): void {
    permit.status = status;
    permit.statusHistory = [
      ...(permit.statusHistory ?? []),
      { status, timestamp: new Date().toISOString(), note, actor },
    ];
  }

  private checkWatchlist(name: string): boolean {
    const lower = name.toLowerCase();
    return WATCHLIST.some((term) => lower.includes(term));
  }

  private paginate(
    records: Permit[],
    total: number,
    page: number,
    limit: number,
  ): PaginatedPermits {
    return {
      data: records.map((record) => this.toResponse(record)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  private buildHistory(permit: Permit): StatusHistoryEntry[] {
    if (permit.statusHistory && permit.statusHistory.length > 0) {
      return permit.statusHistory;
    }
    const history: StatusHistoryEntry[] = [
      {
        status: PermitStatus.SUBMITTED,
        timestamp: permit.createdAt.toISOString(),
        note: 'Application submitted',
      },
    ];
    if (permit.status !== PermitStatus.SUBMITTED) {
      history.push({
        status: permit.status,
        timestamp: permit.updatedAt.toISOString(),
      });
    }
    return history;
  }

  private toResponse(permit: Permit): PermitResponse {
    return {
      id: permit.id,
      userId: permit.userId,
      applicantName: permit.applicantName,
      dob: permit.dob,
      gender: permit.gender,
      nationality: permit.nationality,
      aadhaarLast4: permit.aadhaarNumber.slice(-4),
      travelDetails: permit.travelDetails,
      sponsorDetails: permit.sponsorDetails,
      status: permit.status,
      watchlistHit: permit.watchlistHit ?? false,
      createdAt: permit.createdAt,
      updatedAt: permit.updatedAt,
    };
  }
}
