import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum GateDirection {
  ENTRY = 'ENTRY',
  EXIT = 'EXIT',
}

/** A scan event recorded at a check gate (entry or exit). */
@Entity('gate_events')
export class GateEvent {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column('uuid')
  permitId!: string;

  /** Denormalized for fast entry-log display. */
  @Column()
  applicantName!: string;

  @Column()
  gateId!: string;

  @Column({ type: 'enum', enum: GateDirection })
  direction!: GateDirection;

  @Column()
  officerId!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
