import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, Matches, IsInt, Min, Max } from 'class-validator';

export class CreateFilmDto {
  @ApiProperty({ example: 'Тіні забутих предків' })
  @IsString()
  @Matches(/\S/)
  title!: string;

  @ApiProperty({ example: 97, minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  durationMinutes!: number;

  @ApiProperty({ example: 1965 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  releaseYear!: number;
}

export class UpdateFilmDto extends PartialType(CreateFilmDto, {
  skipNullProperties: false,
}) {}
export type Film = CreateFilmDto & { id: string };
