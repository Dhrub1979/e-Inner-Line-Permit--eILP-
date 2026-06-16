import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, MaxLength, MinLength } from 'class-validator';

export enum PoliceResult {
  CLEAR = 'CLEAR',
  FLAG = 'FLAG',
  REJECT = 'REJECT',
}

export class PoliceVerificationDto {
  @ApiProperty({ enum: PoliceResult })
  @IsEnum(PoliceResult)
  result!: PoliceResult;

  @ApiProperty({ description: 'Mandatory verification remarks' })
  @IsString()
  @MinLength(3, { message: 'Remarks are mandatory for police verification' })
  @MaxLength(500)
  remarks!: string;
}
