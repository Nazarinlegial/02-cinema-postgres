import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { FilmsService } from './films.service';
import { CreateFilmDto, UpdateFilmDto } from './film.dto';

@ApiTags('Films')
@Controller('films')
export class FilmsController {
  constructor(private readonly films: FilmsService) {}

  @Post()
  @ApiResponse({ status: 201, description: 'Створений фільм' })
  @ApiResponse({ status: 400, description: 'Некоректні дані запиту' })
  create(@Body() dto: CreateFilmDto) {
    return this.films.create(dto);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Усі фільми' })
  list() {
    return this.films.list();
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Фільм' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  get(@Param('id') id: string) {
    return this.films.get(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, description: 'Оновлений фільм' })
  @ApiResponse({ status: 400, description: 'Некоректні дані запиту' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  update(@Param('id') id: string, @Body() dto: UpdateFilmDto) {
    return this.films.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Фільм видалено' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  @ApiResponse({ status: 409, description: 'Конфлікт з наявними даними' })
  remove(@Param('id') id: string) {
    return this.films.remove(id);
  }
}
