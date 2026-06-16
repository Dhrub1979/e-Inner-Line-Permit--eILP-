import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditService } from '../../application/audit/audit.service';
import { GateEvent } from '../../infrastructure/database/entities/gate-event.entity';
import { Permit } from '../../infrastructure/database/entities/permit.entity';
import { AuditController } from './audit.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Permit, GateEvent])],
  controllers: [AuditController],
  providers: [AuditService],
})
export class AuditModule {}
