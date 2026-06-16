import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** An enforcement incident report (DTF). */
@Entity('incidents')
export class Incident {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ nullable: true })
  permitId?: string;

  @Column()
  location!: string;

  @Column()
  nature!: string;

  @Column({ type: 'text' })
  actionTaken!: string;

  @Column()
  reportedBy!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
