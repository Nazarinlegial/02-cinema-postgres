import dataSource from './data-source';
import { Film } from './films/entities/film.entity';
import { Hall } from './halls/entities/hall.entity';
import { Showing } from './showings/entities/showing.entity';
import { Booking } from './showings/entities/booking.entity';
import { BookingSeat } from './showings/entities/booking-seat.entity';

const id = (n: number) =>
  '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
async function seed() {
  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      await manager.save(Film, [
        {
          id: id(1),
          title: 'Мої думки тихі',
          durationMinutes: 104,
          releaseYear: 2019,
        },
        { id: id(2), title: 'Земля', durationMinutes: 79, releaseYear: 1930 },
      ]);
      await manager.save(Hall, [
        { id: id(3), name: 'Велика зала', rows: 7, seatsPerRow: 12 },
        { id: id(4), name: 'Мала зала', rows: 3, seatsPerRow: 6 },
      ]);
      await manager.save(
        Showing,
        [1, 2, 3, 4].map((day, index) => ({
          id: id(5 + index),
          filmId: id(1 + (index % 2)),
          hallId: id(3 + (index % 2)),
          startsAt: new Date(Date.UTC(2099, 6, day, 17)),
          price: 12000 + index * 500,
        })),
      );
      await manager.save(Booking, {
        id: id(9),
        showingId: id(5),
        totalPrice: 12000,
      });
      await manager.save(BookingSeat, {
        id: id(10),
        showingId: id(5),
        bookingId: id(9),
        row: 1,
        seat: 1,
      });
    });
  } finally {
    await dataSource.destroy();
  }
}
void seed();
