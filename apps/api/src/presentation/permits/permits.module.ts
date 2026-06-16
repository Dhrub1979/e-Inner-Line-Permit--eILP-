import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermitsService } from '../../application/permits/permits.service';
import { Permit } from '../../infrastructure/database/entities/permit.entity';
import { PermitsController } from './permits.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Permit])],
  controllers: [PermitsController],
  providers: [PermitsService],
})
export class PermitsModule {}
