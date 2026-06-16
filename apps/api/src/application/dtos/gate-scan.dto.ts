import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { GateDirection } from '../../infrastructure/database/entities/gate-event.entity';

export class GateScanDto {
  @ApiProperty()
  @IsUUID()
  permitId!: string;

  @ApiProperty({ example: 'hollongi' })
  @IsString()
  @IsNotEmpty()
  gateId!: string;

  @ApiProperty({ enum: GateDirection })
  @IsEnum(GateDirection)
  direction!: GateDirection;
}
