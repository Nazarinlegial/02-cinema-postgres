import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { HallsService } from './halls.service';
import { CreateHallDto } from './hall.dto';

@ApiTags('Halls')
@Controller('halls')
export class HallsController {
  constructor(private readonly halls: HallsService) {}

  @Post()
  @ApiResponse({ status: 201, description: 'Створений зал' })
  @ApiResponse({ status: 400, description: 'Некоректні дані запиту' })
  @ApiResponse({ status: 409, description: 'Конфлікт з наявними даними' })
  create(@Body() dto: CreateHallDto) {
    return this.halls.create(dto);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Усі зали' })
  list() {
    return this.halls.list();
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Зал з переліком місць' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  withSeats(@Param('id') id: string) {
    return this.halls.withSeats(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Зал видалено' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  @ApiResponse({ status: 409, description: 'Конфлікт з наявними даними' })
  remove(@Param('id') id: string) {
    return this.halls.remove(id);
  }
}
