import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type, Transform, type TransformFnParams } from 'class-transformer';
import {
  IsArray,
  ArrayNotEmpty,
  ArrayUnique,
  IsInt,
  IsIn,
  IsISO8601,
  IsObject,
  IsOptional,
  IsUUID,
  Matches,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { SeatDto, seatKey } from '../halls/hall.dto';

export class CreateShowingDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  filmId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  hallId!: string;

  @ApiProperty({ example: '2099-08-01T16:30:00Z', format: 'date-time' })
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(/^\d{4}-\d\d-\d\dT\d\d:\d\d/)
  startsAt!: string;

  @ApiProperty({ example: 12500, minimum: 1, description: 'Ціна у копійках' })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  price!: number;
}

function integerParam({ value }: TransformFnParams): number {
  return typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
}
export class ShowingQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1, type: Number })
  @Transform(integerParam)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20, type: Number })
  @Transform(integerParam)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsIn(['asc', 'desc'])
  sort: 'asc' | 'desc' = 'asc';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  filmId?: string;

  @ApiPropertyOptional({ format: 'date', example: '2099-08-01' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  date?: string;
}

export class CreateBookingDto {
  @ApiProperty({ type: [SeatDto], minItems: 1, uniqueItems: true })
  @IsArray()
  @ArrayNotEmpty()
  @IsObject({ each: true })
  @ArrayUnique<SeatDto>((seat) => seat && seatKey(seat))
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats!: SeatDto[];
}

export type Showing = CreateShowingDto & { id: string };
class ShowingItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() filmTitle!: string;
  @ApiProperty() hallName!: string;
  @ApiProperty({ format: 'date-time' }) startsAt!: Date;
  @ApiProperty({ description: 'Ціна у копійках' }) price!: number;
}
export class ShowingPageDto {
  @ApiProperty({ type: [ShowingItemDto] }) items!: ShowingItemDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}
export interface Booking {
  id: string;
  showingId: string;
  seats: SeatDto[];
  totalPrice: number;
}
