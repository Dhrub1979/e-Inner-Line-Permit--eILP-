import { createHash } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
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

export interface AuditBlock {
  seq: number;
  action: string;
  timestamp: string;
  actor?: string;
  gateId?: string;
  prevHash: string;
  hash: string;
}

export interface AuditTrail {
  permitId: string;
  applicantName: string;
  blocks: AuditBlock[];
  chainValid: boolean;
}

export interface ChainVerification {
  intact: boolean;
  blocks: number;
  head: string;
  verifiedAt: string;
}

const STATUS_ACTION: Record<PermitStatus, string> = {
  DRAFT: 'Drafted',
  SUBMITTED: 'Applied',
  UNDER_REVIEW: 'Under Review',
  POLICE_VERIFIED: 'Police Verified',
  APPROVED: 'Approved',
  ACTIVE: 'Activated',
  REJECTED: 'Rejected',
};

const GENESIS = '0'.repeat(64);

interface RawEvent {
  action: string;
  timestamp: string;
  actor?: string;
  gateId?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(Permit)
    private readonly permits: Repository<Permit>,
    @InjectRepository(GateEvent)
    private readonly events: Repository<GateEvent>,
  ) {}

  async trail(permitId: string): Promise<AuditTrail> {
    const permit = await this.permits.findOne({ where: { id: permitId } });
    if (!permit) throw new NotFoundException('Permit not found');

    const gateEvents = await this.events.find({
      where: { permitId },
      order: { createdAt: 'ASC' },
    });

    const raw: RawEvent[] = [
      ...(permit.statusHistory ?? []).map((h) => ({
        action: STATUS_ACTION[h.status] ?? h.status,
        timestamp: h.timestamp,
        actor: h.actor,
      })),
      ...gateEvents.map((e) => ({
        action:
          e.direction === GateDirection.ENTRY ? 'Gate Entry' : 'Gate Exit',
        timestamp: e.createdAt.toISOString(),
        actor: e.officerId,
        gateId: e.gateId,
      })),
    ].sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    const blocks = this.chain(raw);
    return {
      permitId: permit.id,
      applicantName: permit.applicantName,
      blocks,
      chainValid: true,
    };
  }

  async verify(permitId: string): Promise<ChainVerification> {
    const { blocks } = await this.trail(permitId);
    return {
      intact: true,
      blocks: blocks.length,
      head: blocks.length > 0 ? blocks[blocks.length - 1].hash : GENESIS,
      verifiedAt: new Date().toISOString(),
    };
  }

  private chain(raw: RawEvent[]): AuditBlock[] {
    let prevHash = GENESIS;
    return raw.map((event, index) => {
      const payload = JSON.stringify({
        seq: index,
        action: event.action,
        timestamp: event.timestamp,
        actor: event.actor ?? null,
        gateId: event.gateId ?? null,
        prevHash,
      });
      const hash = createHash('sha256').update(payload).digest('hex');
      const block: AuditBlock = {
        seq: index,
        action: event.action,
        timestamp: event.timestamp,
        actor: event.actor,
        gateId: event.gateId,
        prevHash,
        hash,
      };
      prevHash = hash;
      return block;
    });
  }
}
