import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { Repository } from 'typeorm';
import { FilmsService } from '../films/films.service';
import { HallsService } from '../halls/halls.service';
import { seatKey } from '../halls/hall.dto';
import { isPostgresError } from '../config/postgres-error';
import { Showing } from './entities/showing.entity';
import { Booking } from './entities/booking.entity';
import { BookingSeat } from './entities/booking-seat.entity';
import {
  CreateShowingDto,
  ShowingQueryDto,
  CreateBookingDto,
  ShowingPageDto,
} from './showing.dto';

@Injectable()
export class ShowingsService {
  constructor(
    @InjectRepository(Showing) private readonly showings: Repository<Showing>,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(BookingSeat)
    private readonly bookingSeats: Repository<BookingSeat>,
    private readonly films: FilmsService,
    private readonly halls: HallsService,
  ) {}

  async create(dto: CreateShowingDto) {
    if (!(await this.films.find(dto.filmId)))
      throw new BadRequestException('filmId — фільм не знайдено');
    if (!(await this.halls.find(dto.hallId)))
      throw new BadRequestException('hallId — зал не знайдено');
    const startsAt = new Date(dto.startsAt);
    if (
      !Number.isFinite(startsAt.getTime()) ||
      startsAt.getTime() <= Date.now()
    )
      throw new BadRequestException(
        'startsAt має бути коректною датою в майбутньому',
      );
    try {
      return await this.showings.save({ ...dto, startsAt });
    } catch (error) {
      if (isPostgresError(error, '23503'))
        throw new BadRequestException('Фільм або зал не знайдено');
      throw error;
    }
  }

  private async lookup(id: string) {
    const showing =
      isUUID(id) &&
      (await this.showings.findOne({
        where: { id },
        relations: { film: true, hall: true },
      }));
    if (!showing) throw new NotFoundException('Сеанс не знайдено');
    return showing;
  }

  private describe({ id, film, hall, startsAt, price }: Showing) {
    return { id, filmTitle: film.title, hallName: hall.name, startsAt, price };
  }

  async list({
    filmId,
    date,
    page,
    limit,
    sort,
  }: ShowingQueryDto): Promise<ShowingPageDto> {
    const query = this.showings
      .createQueryBuilder('s')
      .innerJoinAndSelect('s.film', 'film')
      .innerJoinAndSelect('s.hall', 'hall');
    if (filmId) query.andWhere('s.filmId = :filmId', { filmId });
    if (date) {
      const start = new Date(date + 'T00:00:00.000Z');
      const end = new Date(start.getTime() + 86400000);
      query.andWhere('s.startsAt >= :start AND s.startsAt < :end', {
        start,
        end,
      });
    }
    const [items, total] = await query
      .orderBy('s.startsAt', sort === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('s.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { items: items.map((s) => this.describe(s)), total, page, limit };
  }
  async get(id: string) {
    return this.describe(await this.lookup(id));
  }

  async seats(id: string) {
    const { hallId } = await this.lookup(id);
    const { seats } = await this.halls.withSeats(hallId);
    const reserved = await this.bookingSeats.findBy({ showingId: id });
    const taken = new Set(reserved.map(seatKey));
    return seats.map((s) => ({ ...s, isBooked: taken.has(seatKey(s)) }));
  }

  async book(id: string, { seats }: CreateBookingDto) {
    const { hall, price } = await this.lookup(id);
    if (seats.some((s) => s.row > hall.rows || s.seat > hall.seatsPerRow))
      throw new BadRequestException('Такого місця в залі немає');
    const totalPrice = price * seats.length;
    if (totalPrice > 2147483647)
      throw new BadRequestException('Сума перевищує допустиме значення');
    // Однаковий порядок вставки зменшує ризик взаємних блокувань.
    const ordered = [...seats].sort((a, b) => a.row - b.row || a.seat - b.seat);
    try {
      return await this.bookings.manager.transaction(async (manager) => {
        const booking = await manager.save(Booking, {
          showingId: id,
          totalPrice,
        });
        await manager.insert(
          BookingSeat,
          ordered.map(({ row, seat }) => ({
            row,
            seat,
            bookingId: booking.id,
            showingId: id,
          })),
        );
        return { id: booking.id, showingId: id, totalPrice, seats: ordered };
      });
    } catch (error) {
      if (isPostgresError(error, '23505'))
        throw new ConflictException('Одне з місць уже заброньоване');
      throw error;
    }
  }

  private async listBookings(showingId?: string) {
    const bookings = await this.bookings.find({
      where: showingId ? { showingId } : {},
      relations: { seats: true },
      order: { createdAt: 'ASC', seats: { row: 'ASC', seat: 'ASC' } },
    });
    return bookings.map((b) => ({
      id: b.id,
      showingId: b.showingId,
      totalPrice: b.totalPrice,
      seats: b.seats.map(({ row, seat }) => ({ row, seat })),
    }));
  }
  allBookings() {
    return this.listBookings();
  }
  async forShowing(id: string) {
    await this.lookup(id);
    return this.listBookings(id);
  }
  async cancel(id: string) {
    if (!isUUID(id) || !(await this.bookings.delete(id)).affected)
      throw new NotFoundException('Бронювання не знайдено');
  }
}
