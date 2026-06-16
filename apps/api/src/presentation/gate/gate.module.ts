import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GateService } from '../../application/gate/gate.service';
import { GateEvent } from '../../infrastructure/database/entities/gate-event.entity';
import { Permit } from '../../infrastructure/database/entities/permit.entity';
import { GateController } from './gate.controller';

@Module({
  imports: [TypeOrmModule.forFeature([GateEvent, Permit])],
  controllers: [GateController],
  providers: [GateService],
})
export class GateModule {}
