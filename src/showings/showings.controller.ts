import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { ShowingsService } from './showings.service';
import {
  CreateShowingDto,
  ShowingQueryDto,
  CreateBookingDto,
  ShowingPageDto,
} from './showing.dto';

@ApiTags('Showings')
@Controller()
export class ShowingsController {
  constructor(private readonly showings: ShowingsService) {}

  @Post('showings')
  @ApiResponse({ status: 201, description: 'Створений сеанс' })
  @ApiResponse({ status: 400, description: 'Некоректні дані запиту' })
  create(@Body() dto: CreateShowingDto) {
    return this.showings.create(dto);
  }

  @Get('showings')
  @ApiResponse({
    status: 200,
    type: ShowingPageDto,
    description: 'Розклад сеансів за UTC',
  })
  @ApiResponse({ status: 400, description: 'Некоректні дані запиту' })
  list(@Query() query: ShowingQueryDto) {
    return this.showings.list(query);
  }

  @Get('showings/:id')
  @ApiResponse({ status: 200, description: 'Сеанс з назвами фільму й залу' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  get(@Param('id') id: string) {
    return this.showings.get(id);
  }

  @Get('showings/:id/seats')
  @ApiResponse({ status: 200, description: 'Стан місць на сеансі' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  seats(@Param('id') id: string) {
    return this.showings.seats(id);
  }

  @Get('bookings')
  @ApiResponse({ status: 200, description: 'Усі бронювання' })
  allBookings() {
    return this.showings.allBookings();
  }

  @Post('showings/:id/bookings')
  @ApiResponse({ status: 201, description: 'Створене бронювання' })
  @ApiResponse({ status: 400, description: 'Некоректні дані запиту' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  @ApiResponse({ status: 409, description: 'Конфлікт з наявними даними' })
  book(@Param('id') id: string, @Body() dto: CreateBookingDto) {
    return this.showings.book(id, dto);
  }

  @Get('showings/:id/bookings')
  @ApiResponse({ status: 200, description: 'Бронювання на сеансі' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  forShowing(@Param('id') id: string) {
    return this.showings.forShowing(id);
  }

  @Delete('bookings/:id')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Бронювання скасовано' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  cancel(@Param('id') id: string) {
    return this.showings.cancel(id);
  }
}
