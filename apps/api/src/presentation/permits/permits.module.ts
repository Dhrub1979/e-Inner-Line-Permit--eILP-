import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermitsService } from '../../application/permits/permits.service';
import { Permit } from '../../infrastructure/database/entities/permit.entity';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { PermitsController } from './permits.controller';
import { PermitsPublicController } from './permits-public.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Permit]), StorageModule],
  controllers: [PermitsController, PermitsPublicController],
  providers: [PermitsService],
})
export class PermitsModule {}
