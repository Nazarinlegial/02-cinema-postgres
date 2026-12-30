import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUUID } from 'class-validator';
import { isPostgresError } from '../config/postgres-error';
import { Film } from './entities/film.entity';
import { CreateFilmDto, UpdateFilmDto } from './film.dto';

@Injectable()
export class FilmsService {
  constructor(
    @InjectRepository(Film) private readonly films: Repository<Film>,
  ) {}
  async create(dto: CreateFilmDto) {
    return this.films.save(dto);
  }
  list() {
    return this.films.find({ order: { id: 'ASC' } });
  }
  find(id: string) {
    return isUUID(id) ? this.films.findOneBy({ id }) : null;
  }
  async get(id: string) {
    const item = await this.find(id);
    if (!item) throw new NotFoundException('Фільм не знайдено');
    return item;
  }
  async update(id: string, dto: UpdateFilmDto) {
    const film = await this.get(id);
    return this.films.save({ ...film, ...dto });
  }
  async remove(id: string) {
    try {
      if (!isUUID(id) || !(await this.films.delete(id)).affected)
        throw new NotFoundException('Фільм не знайдено');
    } catch (error) {
      if (isPostgresError(error, '23503'))
        throw new ConflictException('Фільм є в розкладі');
      throw error;
    }
  }
}
