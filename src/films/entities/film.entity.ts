import { Column, Entity, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Showing } from '../../showings/entities/showing.entity';
@Entity('films')
export class Film {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() title!: string;
  @Column({ name: 'duration_minutes' }) durationMinutes!: number;
  @Column({ name: 'release_year' }) releaseYear!: number;
  @OneToMany(() => Showing, (showing) => showing.film) showings!: Showing[];
}
