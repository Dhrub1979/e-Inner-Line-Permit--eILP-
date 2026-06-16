import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { encryptedColumnTransformer } from '../transformers/encrypted-column.transformer';

export enum PermitStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  POLICE_VERIFIED = 'POLICE_VERIFIED',
  APPROVED = 'APPROVED',
  ACTIVE = 'ACTIVE',
  REJECTED = 'REJECTED',
}

export interface TravelDetails {
  entryDate: string;
  exitDate: string;
  purpose: string;
  entryGate: string;
}

export interface SponsorDetails {
  sponsorName: string;
  sponsorAddress: string;
  relationship: string;
  sponsorContact: string;
}

export interface StatusHistoryEntry {
  status: PermitStatus;
  timestamp: string;
  note?: string;
  /** Keycloak sub of the officer who made the transition (if not the citizen). */
  actor?: string;
}

export type DocumentCategory = 'passport' | 'photo' | 'supporting';

export interface PermitDocument {
  id: string;
  category: DocumentCategory;
  objectKey: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt: string;
}

/**
 * Inner Line Permit application record (persistence/ORM model — infrastructure layer).
 */
@Entity('permits')
export class Permit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Keycloak subject (sub) of the applicant. */
  @Index()
  @Column()
  userId!: string;

  @Column()
  applicantName!: string;

  @Column({ type: 'date' })
  dob!: string;

  @Column()
  gender!: string;

  @Column()
  nationality!: string;

  /** Encrypted at rest (AES-256-GCM via column transformer). */
  @Column({ type: 'text', transformer: encryptedColumnTransformer })
  aadhaarNumber!: string;

  @Column({ type: 'jsonb' })
  travelDetails!: TravelDetails;

  @Column({ type: 'jsonb' })
  sponsorDetails!: SponsorDetails;

  @Column({ type: 'enum', enum: PermitStatus, default: PermitStatus.SUBMITTED })
  status!: PermitStatus;

  /** Set during police verification when the applicant matches a watchlist. */
  @Column({ type: 'boolean', default: false })
  watchlistHit!: boolean;

  /** Ordered list of status transitions with timestamps (for the tracker). */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  statusHistory!: StatusHistoryEntry[];

  /** Uploaded documents (stored in MinIO; only object keys are kept here). */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  documents!: PermitDocument[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
