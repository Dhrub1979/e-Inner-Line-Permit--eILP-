import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Permit,
  PermitStatus,
  type SponsorDetails,
  type StatusHistoryEntry,
  type TravelDetails,
} from '../../infrastructure/database/entities/permit.entity';
import type { CreatePermitDto } from '../dtos/create-permit.dto';

/** Safe summary returned to clients (Aadhaar masked). */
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
  createdAt: Date;
  updatedAt: Date;
}

export interface PermitDetailResponse extends PermitResponse {
  statusHistory: StatusHistoryEntry[];
}

export interface PaginatedPermits {
  data: PermitResponse[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Injectable()
export class PermitsService {
  constructor(
    @InjectRepository(Permit)
    private readonly permits: Repository<Permit>,
  ) {}

  async create(userId: string, dto: CreatePermitDto): Promise<PermitResponse> {
    const now = new Date().toISOString();
    const permit = this.permits.create({
      userId,
      applicantName: dto.applicantName,
      dob: dto.dob,
      gender: dto.gender,
      nationality: dto.nationality,
      aadhaarNumber: dto.aadhaarNumber, // encrypted at rest by the column transformer
      travelDetails: dto.travelDetails,
      sponsorDetails: dto.sponsorDetails,
      status: PermitStatus.SUBMITTED,
      statusHistory: [
        {
          status: PermitStatus.SUBMITTED,
          timestamp: now,
          note: 'Application submitted',
        },
      ],
    });
    const saved = await this.permits.save(permit);
    return this.toResponse(saved);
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

  async findOneForUser(
    userId: string,
    id: string,
  ): Promise<PermitDetailResponse> {
    const permit = await this.permits.findOne({ where: { id, userId } });
    if (!permit) {
      throw new NotFoundException('Permit application not found');
    }
    return {
      ...this.toResponse(permit),
      statusHistory: this.buildHistory(permit),
    };
  }

  private buildHistory(permit: Permit): StatusHistoryEntry[] {
    if (permit.statusHistory && permit.statusHistory.length > 0) {
      return permit.statusHistory;
    }
    // Fallback for legacy rows created before statusHistory existed.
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
      createdAt: permit.createdAt,
      updatedAt: permit.updatedAt,
    };
  }
}
