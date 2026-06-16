import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsService } from '../../application/analytics/analytics.service';
import { GateEvent } from '../../infrastructure/database/entities/gate-event.entity';
import { Permit } from '../../infrastructure/database/entities/permit.entity';
import { AnalyticsController } from './analytics.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Permit, GateEvent])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
