import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateIncidentDto {
  @ApiPropertyOptional({ description: 'Related permit ID (optional)' })
  @IsOptional()
  @IsString()
  permitId?: string;

  @ApiProperty({ example: 'Banderdewa check gate' })
  @IsString()
  @MinLength(2)
  location!: string;

  @ApiProperty({ example: 'Overstay detained' })
  @IsString()
  @MinLength(2)
  nature!: string;

  @ApiProperty({ example: 'Issued notice, escorted to office' })
  @IsString()
  @MinLength(2)
  actionTaken!: string;
}
