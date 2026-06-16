import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  GateDirection,
  GateEvent,
} from '../../infrastructure/database/entities/gate-event.entity';
import {
  Permit,
  PermitStatus,
} from '../../infrastructure/database/entities/permit.entity';
import type { GateScanDto } from '../dtos/gate-scan.dto';

export interface GateScanResult {
  decision: 'GO' | 'STOP';
  reason?: string;
  permitId?: string;
  applicantName?: string;
  status?: PermitStatus;
  validFrom?: string;
  validTo?: string;
  entryGate?: string;
  direction?: GateDirection;
  entryCount: number;
  exitCount: number;
}

export interface GateEventView {
  id: string;
  permitId: string;
  applicantName: string;
  gateId: string;
  direction: GateDirection;
  at: string;
}

@Injectable()
export class GateService {
  constructor(
    @InjectRepository(GateEvent)
    private readonly events: Repository<GateEvent>,
    @InjectRepository(Permit)
    private readonly permits: Repository<Permit>,
  ) {}

  async scan(dto: GateScanDto, officerId: string): Promise<GateScanResult> {
    const permit = await this.permits.findOne({ where: { id: dto.permitId } });
    if (!permit) {
      return {
        decision: 'STOP',
        reason: 'Permit not found',
        entryCount: 0,
        exitCount: 0,
      };
    }

    const now = new Date();
    const notExpired =
      now <= new Date(`${permit.travelDetails.exitDate}T23:59:59`);
    const approved =
      permit.status === PermitStatus.APPROVED ||
      permit.status === PermitStatus.ACTIVE;
    const valid = approved && notExpired;

    await this.events.save(
      this.events.create({
        permitId: permit.id,
        applicantName: permit.applicantName,
        gateId: dto.gateId,
        direction: dto.direction,
        officerId,
      }),
    );

    const [entryCount, exitCount] = await Promise.all([
      this.events.count({
        where: { permitId: permit.id, direction: GateDirection.ENTRY },
      }),
      this.events.count({
        where: { permitId: permit.id, direction: GateDirection.EXIT },
      }),
    ]);

    return {
      decision: valid ? 'GO' : 'STOP',
      reason: valid
        ? undefined
        : !approved
          ? 'Permit not approved'
          : 'Permit expired',
      permitId: permit.id,
      applicantName: permit.applicantName,
      status: permit.status,
      validFrom: permit.travelDetails.entryDate,
      validTo: permit.travelDetails.exitDate,
      entryGate: permit.travelDetails.entryGate,
      direction: dto.direction,
      entryCount,
      exitCount,
    };
  }

  async recentEvents(limit = 20): Promise<GateEventView[]> {
    const rows = await this.events.find({
      order: { createdAt: 'DESC' },
      take: limit,
    });
    return rows.map((e) => this.toView(e));
  }

  async eventsForPermit(permitId: string): Promise<GateEventView[]> {
    const rows = await this.events.find({
      where: { permitId },
      order: { createdAt: 'ASC' },
    });
    return rows.map((e) => this.toView(e));
  }

  private toView(e: GateEvent): GateEventView {
    return {
      id: e.id,
      permitId: e.permitId,
      applicantName: e.applicantName,
      gateId: e.gateId,
      direction: e.direction,
      at: e.createdAt.toISOString(),
    };
  }
}
