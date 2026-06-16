import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum ReviewDecision {
  MARK_UNDER_REVIEW = 'MARK_UNDER_REVIEW',
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
}

export class ReviewPermitDto {
  @ApiProperty({ enum: ReviewDecision })
  @IsEnum(ReviewDecision)
  decision!: ReviewDecision;

  @ApiPropertyOptional({
    description: 'Reviewer remarks (required for REJECT)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  remarks?: string;
}
