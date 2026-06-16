import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { PermitStatus } from '../../infrastructure/database/entities/permit.entity';
import { PaginationQueryDto } from './pagination-query.dto';

export class ListPermitsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PermitStatus })
  @IsOptional()
  @IsEnum(PermitStatus)
  status?: PermitStatus;

  @ApiPropertyOptional({ description: 'Filter by entry gate' })
  @IsOptional()
  @IsString()
  gate?: string;

  @ApiPropertyOptional({ description: 'Filter by applicant nationality' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({ description: 'Created on/after (ISO date)' })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({ description: 'Created on/before (ISO date)' })
  @IsOptional()
  @IsDateString()
  toDate?: string;
}
