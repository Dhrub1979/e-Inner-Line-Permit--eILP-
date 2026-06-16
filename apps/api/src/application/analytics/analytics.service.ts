import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GateEvent } from '../../infrastructure/database/entities/gate-event.entity';
import {
  Permit,
  PermitStatus,
} from '../../infrastructure/database/entities/permit.entity';

export interface AnalyticsSummary {
  activeToday: number;
  overstays: number;
  pendingVerifications: number;
  totalPermits: number;
}

export interface CountRow {
  label: string;
  count: number;
}

export interface OverstayRow {
  id: string;
  applicantName: string;
  nationality: string;
  entryGate: string;
  exitDate: string;
  daysOverdue: number;
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Permit)
    private readonly permits: Repository<Permit>,
    @InjectRepository(GateEvent)
    private readonly events: Repository<GateEvent>,
  ) {}

  async summary(): Promise<AnalyticsSummary> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const today = new Date().toISOString().slice(0, 10);

    const [activeToday, pendingVerifications, totalPermits, overstaysRows] =
      await Promise.all([
        this.permits
          .createQueryBuilder('p')
          .where('p."createdAt" >= :start', { start: start.toISOString() })
          .getCount(),
        this.permits.count({ where: { status: PermitStatus.UNDER_REVIEW } }),
        this.permits.count(),
        this.permits
          .createQueryBuilder('p')
          .where(`p."travelDetails"->>'exitDate' < :today`, { today })
          .andWhere('p.status IN (:...st)', {
            st: [PermitStatus.APPROVED, PermitStatus.ACTIVE],
          })
          .getCount(),
      ]);

    return {
      activeToday,
      overstays: overstaysRows,
      pendingVerifications,
      totalPermits,
    };
  }

  async applicationsByDay(days = 30): Promise<CountRow[]> {
    const safeDays = Math.min(Math.max(Math.floor(days), 1), 365);
    return this.raw<CountRow>(
      `SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS label,
              count(*)::int AS count
       FROM permits
       WHERE "createdAt" >= now() - make_interval(days => $1)
       GROUP BY 1 ORDER BY 1`,
      [safeDays],
    );
  }

  async monthly(months = 12): Promise<CountRow[]> {
    const safeMonths = Math.min(Math.max(Math.floor(months), 1), 36);
    return this.raw<CountRow>(
      `SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS label,
              count(*)::int AS count
       FROM permits
       WHERE "createdAt" >= now() - make_interval(months => $1)
       GROUP BY 1 ORDER BY 1`,
      [safeMonths],
    );
  }

  async statusBreakdown(): Promise<CountRow[]> {
    return this.raw<CountRow>(
      `SELECT status AS label, count(*)::int AS count FROM permits GROUP BY status`,
    );
  }

  async topGates(limit = 10): Promise<CountRow[]> {
    const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 25);
    return this.raw<CountRow>(
      `SELECT "travelDetails"->>'entryGate' AS label, count(*)::int AS count
       FROM permits GROUP BY 1 ORDER BY count DESC LIMIT $1`,
      [safeLimit],
    );
  }

  async origins(): Promise<CountRow[]> {
    return this.raw<CountRow>(
      `SELECT nationality AS label, count(*)::int AS count
       FROM permits GROUP BY nationality ORDER BY count DESC LIMIT 10`,
    );
  }

  private async raw<T>(sql: string, params?: unknown[]): Promise<T[]> {
    const result: unknown = await this.permits.query(sql, params);
    return result as T[];
  }

  async overstayList(): Promise<OverstayRow[]> {
    const today = new Date().toISOString().slice(0, 10);
    const rows = await this.permits
      .createQueryBuilder('p')
      .where(`p."travelDetails"->>'exitDate' < :today`, { today })
      .andWhere('p.status IN (:...st)', {
        st: [PermitStatus.APPROVED, PermitStatus.ACTIVE],
      })
      .getMany();
    return rows
      .map((p) => {
        const exit = new Date(`${p.travelDetails.exitDate}T23:59:59`);
        return {
          id: p.id,
          applicantName: p.applicantName,
          nationality: p.nationality,
          entryGate: p.travelDetails.entryGate,
          exitDate: p.travelDetails.exitDate,
          daysOverdue: Math.max(
            0,
            Math.floor((Date.now() - exit.getTime()) / 86_400_000),
          ),
        };
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
  }

  async recentEvents(limit = 10): Promise<
    {
      id: string;
      applicantName: string;
      gateId: string;
      direction: string;
      at: string;
    }[]
  > {
    const rows = await this.events.find({
      order: { createdAt: 'DESC' },
      take: limit,
    });
    return rows.map((e) => ({
      id: e.id,
      applicantName: e.applicantName,
      gateId: e.gateId,
      direction: e.direction,
      at: e.createdAt.toISOString(),
    }));
  }
}
