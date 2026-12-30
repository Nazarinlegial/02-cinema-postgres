import { Column, Entity, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Showing } from '../../showings/entities/showing.entity';
@Entity('halls')
export class Hall {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) name!: string;
  @Column() rows!: number;
  @Column({ name: 'seats_per_row' }) seatsPerRow!: number;
  @OneToMany(() => Showing, (showing) => showing.hall) showings!: Showing[];
}
