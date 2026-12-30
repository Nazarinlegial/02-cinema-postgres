import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUUID } from 'class-validator';
import { isPostgresError } from '../config/postgres-error';
import { Hall } from './entities/hall.entity';
import { CreateHallDto, SeatDto } from './hall.dto';

@Injectable()
export class HallsService {
  constructor(
    @InjectRepository(Hall) private readonly halls: Repository<Hall>,
  ) {}
  async create(dto: CreateHallDto) {
    if (dto.rows * dto.seatsPerRow > 100000)
      throw new BadRequestException('План залу перевищує 100 000 місць');
    try {
      return await this.halls.save({ ...dto, name: dto.name.trim() });
    } catch (error) {
      if (isPostgresError(error, '23505'))
        throw new ConflictException('Назва залу вже зайнята');
      throw error;
    }
  }
  list() {
    return this.halls.find({ order: { id: 'ASC' } });
  }
  find(id: string) {
    return isUUID(id) ? this.halls.findOneBy({ id }) : null;
  }
  async get(id: string) {
    const item = await this.find(id);
    if (!item) throw new NotFoundException('Зал не знайдено');
    return item;
  }
  async withSeats(id: string) {
    const hall = await this.get(id);
    const seats: SeatDto[] = Array.from(
      { length: hall.rows * hall.seatsPerRow },
      (_, i) => ({
        row: Math.floor(i / hall.seatsPerRow) + 1,
        seat: (i % hall.seatsPerRow) + 1,
      }),
    );
    return { ...hall, seats };
  }
  async remove(id: string) {
    try {
      if (!isUUID(id) || !(await this.halls.delete(id)).affected)
        throw new NotFoundException('Зал не знайдено');
    } catch (error) {
      if (isPostgresError(error, '23503'))
        throw new ConflictException('У залі заплановано сеанси');
      throw error;
    }
  }
}
