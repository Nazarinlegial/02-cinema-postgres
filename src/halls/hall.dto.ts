import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Matches, Min } from 'class-validator';

export class CreateHallDto {
  @ApiProperty({ example: 'Синій' })
  @IsString()
  @Matches(/\S/)
  name!: string;

  @ApiProperty({ example: 3, minimum: 1 })
  @IsInt()
  @Min(1)
  rows!: number;

  @ApiProperty({ example: 5, minimum: 1 })
  @IsInt()
  @Min(1)
  seatsPerRow!: number;
}

export type Hall = CreateHallDto & { id: string };

export class SeatDto {
  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  row!: number;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsInt()
  @Min(1)
  seat!: number;
}

export const seatKey = ({ row, seat }: SeatDto) => `${row}:${seat}`;
