import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Showing } from './entities/showing.entity';
import { ShowingsController } from './showings.controller';
import { ShowingsService } from './showings.service';
import { Booking } from './entities/booking.entity';
import { BookingSeat } from './entities/booking-seat.entity';
import { FilmsModule } from '../films/films.module';
import { HallsModule } from '../halls/halls.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Showing, Booking, BookingSeat]),
    FilmsModule,
    HallsModule,
  ],
  controllers: [ShowingsController],
  providers: [ShowingsService],
})
export class ShowingsModule {}
