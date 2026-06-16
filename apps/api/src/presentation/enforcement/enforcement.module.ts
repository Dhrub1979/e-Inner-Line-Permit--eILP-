import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnforcementService } from '../../application/enforcement/enforcement.service';
import { Incident } from '../../infrastructure/database/entities/incident.entity';
import { Permit } from '../../infrastructure/database/entities/permit.entity';
import { EnforcementController } from './enforcement.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Incident, Permit])],
  controllers: [EnforcementController],
  providers: [EnforcementService],
})
export class EnforcementModule {}
