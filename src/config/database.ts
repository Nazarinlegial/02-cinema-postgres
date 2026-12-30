import { ConfigService } from '@nestjs/config';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsInt,
  IsString,
  Matches,
  Min,
  Max,
  validateSync,
} from 'class-validator';
import type { DataSourceOptions } from 'typeorm';
import { Film } from '../films/entities/film.entity';
import { Hall } from '../halls/entities/hall.entity';
import { Showing } from '../showings/entities/showing.entity';
import { Booking } from '../showings/entities/booking.entity';
import { BookingSeat } from '../showings/entities/booking-seat.entity';
import { CreateCinema1798500000000 } from '../migrations/1798500000000-CreateCinema';

class Environment {
  @IsString() @Matches(/\S/) DB_HOST!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(65535) DB_PORT!: number;
  @IsString() @Matches(/\S/) DB_USERNAME!: string;
  @IsString() @Matches(/\S/) DB_PASSWORD!: string;
  @IsString() @Matches(/\S/) DB_DATABASE!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(65535) PORT = 3000;
}

export function validate(input: Record<string, unknown>) {
  const values = plainToInstance(Environment, input);
  const invalid = validateSync(values);
  if (invalid.length)
    throw new Error(
      'Перевірте параметри .env: ' + invalid.map((e) => e.property).join(', '),
    );
  return values;
}
export function databaseOptions(config: ConfigService): DataSourceOptions {
  return {
    type: 'postgres',
    host: config.getOrThrow<string>('DB_HOST'),
    port: config.getOrThrow<number>('DB_PORT'),
    username: config.getOrThrow<string>('DB_USERNAME'),
    password: config.getOrThrow<string>('DB_PASSWORD'),
    database: config.getOrThrow<string>('DB_DATABASE'),
    synchronize: false,
    uuidExtension: 'pgcrypto',
    entities: [Film, Hall, Showing, Booking, BookingSeat],
    migrations: [CreateCinema1798500000000],
  };
}
