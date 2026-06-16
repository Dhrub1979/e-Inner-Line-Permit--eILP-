import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsString,
  Matches,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class TravelDetailsDto {
  @ApiProperty({ example: '2026-07-01' })
  @IsDateString()
  entryDate!: string;

  @ApiProperty({ example: '2026-07-10' })
  @IsDateString()
  exitDate!: string;

  @ApiProperty({ example: 'Tourism' })
  @IsString()
  @IsNotEmpty()
  purpose!: string;

  @ApiProperty({ example: 'Hollongi (Itanagar)' })
  @IsString()
  @IsNotEmpty()
  entryGate!: string;
}

export class SponsorDetailsDto {
  @ApiProperty({ example: 'Tana Riba' })
  @IsString()
  @MinLength(2)
  sponsorName!: string;

  @ApiProperty({ example: 'Bank Tinali, Itanagar, Arunachal Pradesh' })
  @IsString()
  @MinLength(5)
  sponsorAddress!: string;

  @ApiProperty({ example: 'Employer' })
  @IsString()
  @IsNotEmpty()
  relationship!: string;

  @ApiProperty({ example: '+91 98765 43210' })
  @IsString()
  @Matches(/^[0-9+\-\s]{7,15}$/, { message: 'Enter a valid contact number' })
  sponsorContact!: string;
}

export class CreatePermitDto {
  @ApiProperty({ example: 'Asha Devi' })
  @IsString()
  @MinLength(2)
  applicantName!: string;

  @ApiProperty({ example: '1995-04-23' })
  @IsDateString()
  dob!: string;

  @ApiProperty({ example: 'female' })
  @IsString()
  @IsNotEmpty()
  gender!: string;

  @ApiProperty({ example: 'Indian' })
  @IsString()
  @IsNotEmpty()
  nationality!: string;

  @ApiProperty({
    example: '123412341234',
    description: '12-digit Aadhaar number',
  })
  @Matches(/^\d{12}$/, { message: 'Aadhaar number must be exactly 12 digits' })
  aadhaarNumber!: string;

  @ApiProperty({ type: TravelDetailsDto })
  @ValidateNested()
  @Type(() => TravelDetailsDto)
  travelDetails!: TravelDetailsDto;

  @ApiProperty({ type: SponsorDetailsDto })
  @ValidateNested()
  @Type(() => SponsorDetailsDto)
  sponsorDetails!: SponsorDetailsDto;
}
