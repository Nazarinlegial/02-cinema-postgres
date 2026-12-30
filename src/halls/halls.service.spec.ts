import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { HallsService } from './halls.service';
import { Hall } from './entities/hall.entity';

it('numbers seats starting at one in each row', async () => {
  const context = await Test.createTestingModule({
    providers: [
      HallsService,
      {
        provide: getRepositoryToken(Hall),
        useValue: {
          findOneBy: jest.fn().mockResolvedValue({ rows: 2, seatsPerRow: 2 }),
        },
      },
    ],
  }).compile();
  const service = context.get(HallsService);
  const result = await service.withSeats(
    '00000000-0000-4000-8000-000000000001',
  );
  expect(result.seats).toEqual([
    { row: 1, seat: 1 },
    { row: 1, seat: 2 },
    { row: 2, seat: 1 },
    { row: 2, seat: 2 },
  ]);
  await context.close();
});
