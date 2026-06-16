import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Incident } from '../../infrastructure/database/entities/incident.entity';
import {
  Permit,
  PermitStatus,
} from '../../infrastructure/database/entities/permit.entity';
import type { CreateIncidentDto } from '../dtos/incident.dto';

export interface OverstayView {
  id: string;
  applicantName: string;
  nationality: string;
  entryGate: string;
  exitDate: string;
  daysOverdue: number;
  status: PermitStatus;
}

export interface PermitSearchResult {
  id: string;
  applicantName: string;
  status: PermitStatus;
  nationality: string;
  entryGate: string;
  entryDate: string;
  exitDate: string;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class EnforcementService {
  constructor(
    @InjectRepository(Permit)
    private readonly permits: Repository<Permit>,
    @InjectRepository(Incident)
    private readonly incidents: Repository<Incident>,
  ) {}

  async overstays(): Promise<OverstayView[]> {
    const today = new Date().toISOString().slice(0, 10);
    const rows = await this.permits
      .createQueryBuilder('p')
      .where(`p."travelDetails"->>'exitDate' < :today`, { today })
      .andWhere('p.status IN (:...statuses)', {
        statuses: [PermitStatus.APPROVED, PermitStatus.ACTIVE],
      })
      .getMany();

    return rows
      .map((p) => {
        const exit = new Date(`${p.travelDetails.exitDate}T23:59:59`);
        const daysOverdue = Math.max(
          0,
          Math.floor((Date.now() - exit.getTime()) / 86_400_000),
        );
        return {
          id: p.id,
          applicantName: p.applicantName,
          nationality: p.nationality,
          entryGate: p.travelDetails.entryGate,
          exitDate: p.travelDetails.exitDate,
          daysOverdue,
          status: p.status,
        };
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
  }

  async search(query: string): Promise<PermitSearchResult[]> {
    const qb = this.permits.createQueryBuilder('p');
    if (UUID_RE.test(query)) {
      qb.where('p.id = :id', { id: query });
    } else {
      qb.where('p.applicantName ILIKE :q', { q: `%${query}%` });
    }
    const rows = await qb.orderBy('p.createdAt', 'DESC').take(25).getMany();
    return rows.map((p) => ({
      id: p.id,
      applicantName: p.applicantName,
      status: p.status,
      nationality: p.nationality,
      entryGate: p.travelDetails.entryGate,
      entryDate: p.travelDetails.entryDate,
      exitDate: p.travelDetails.exitDate,
    }));
  }

  async createIncident(
    dto: CreateIncidentDto,
    reportedBy: string,
  ): Promise<Incident> {
    return this.incidents.save(this.incidents.create({ ...dto, reportedBy }));
  }

  listIncidents(): Promise<Incident[]> {
    return this.incidents.find({ order: { createdAt: 'DESC' }, take: 50 });
  }
}
