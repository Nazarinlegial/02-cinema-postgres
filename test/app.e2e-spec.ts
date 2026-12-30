import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import admin from '../src/data-source';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { Film } from '../src/films/film.dto';
import type { Hall } from '../src/halls/hall.dto';
import type { Showing, Booking } from '../src/showings/showing.dto';

describe('Cinema HTTP API', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  let film: Film;
  let hall: Hall;
  let session: Showing;
  const startsAt = '2099-08-01T16:30:00.000Z';
  const first = { row: 1, seat: 1 };
  const second = { row: 1, seat: 2 };
  const third = { row: 3, seat: 5 };
  const testDatabase = 'cinema_test_' + randomUUID().replaceAll('-', '');
  let created = false;

  beforeAll(async () => {
    if (
      admin.options.type !== 'postgres' ||
      !['localhost', '127.0.0.1'].includes(admin.options.host ?? '')
    ) {
      throw new Error('Use a local PostgreSQL instance for integration tests');
    }
    await admin.initialize();
    await admin.query(`CREATE DATABASE "${testDatabase}"`);
    created = true;
  });
  afterAll(async () => {
    if (created) await admin.query(`DROP DATABASE "${testDatabase}"`);
    if (admin.isInitialized) await admin.destroy();
  });

  beforeEach(async () => {
    if (!created || admin.options.type !== 'postgres')
      throw new Error('Test database unavailable');
    const connection = await new DataSource({
      ...admin.options,
      database: testDatabase,
    }).initialize();
    await connection.runMigrations();
    await connection.query(
      'TRUNCATE booking_seats, bookings, showings, films, halls',
    );
    const fixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DataSource)
      .useValue(connection)
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());
    film = (
      await http
        .post('/films')
        .send({
          title: 'Film',
          durationMinutes: 90,
          releaseYear: 2023,
          extra: 1,
        })
        .expect(201)
    ).body as Film;
    hall = (
      await http
        .post('/halls')
        .send({ name: 'Main', rows: 3, seatsPerRow: 5 })
        .expect(201)
    ).body as Hall;
    session = (
      await http
        .post('/showings')
        .send({ filmId: film.id, hallId: hall.id, startsAt, price: 12500 })
        .expect(201)
    ).body as Showing;
  });
  afterEach(async () => {
    await app.close();
  });

  it('publishes documentation for each operation', async () => {
    await http.get('/docs').expect(200);
    const schema = (await http.get('/docs-json').expect(200)).body as {
      paths: Record<string, Record<string, unknown>>;
    };
    expect(
      Object.values(schema.paths).flatMap((path) => Object.keys(path)),
    ).toHaveLength(17);
  });

  it('strips unknown fields, validates updates and protects references', async () => {
    expect(film).not.toHaveProperty('extra');
    await http
      .patch('/films/' + film.id)
      .send({ title: null })
      .expect(400);
    await http
      .patch('/films/' + film.id)
      .send({ title: 'New', id: 'ignored' })
      .expect(200, { ...film, title: 'New' });
    await http.get('/films/' + film.id).expect(200, { ...film, title: 'New' });
    await http.delete('/films/' + film.id).expect(409);
    await http.delete('/halls/' + hall.id).expect(409);
    await http.post('/halls').send(hall).expect(409);
    await http
      .post('/showings')
      .send({ ...session, filmId: randomUUID() })
      .expect(400, /filmId/);
    await http
      .post('/showings')
      .send({ ...session, hallId: randomUUID() })
      .expect(400, /hallId/);
  });

  it('filters by film and UTC date and breaks ties by ID', async () => {
    const other = (
      await http
        .post('/films')
        .send({ ...film, title: 'Other' })
        .expect(201)
    ).body as Film;
    const extra = (await http.post('/showings').send(session).expect(201))
      .body as Showing;
    await http
      .post('/showings')
      .send({ ...session, filmId: other.id })
      .expect(201);
    await http
      .post('/showings')
      .send({ ...session, startsAt: '2099-08-01T01:00:00+03:00' })
      .expect(201);
    const result = await http
      .get('/showings')
      .query({ date: '2099-08-01', filmId: film.id })
      .expect(200);
    expect(result.body).toEqual({
      page: 1,
      limit: 20,
      total: 2,
      items: [extra.id, session.id].sort().map((id) => ({
        id,
        filmTitle: 'Film',
        hallName: 'Main',
        startsAt,
        price: 12500,
      })),
    });
    await http.get('/showings').query({ date: '2099-02-29' }).expect(400);
  });

  it('paginates after sorting, with totals for the whole query', async () => {
    const later = (
      await http
        .post('/showings')
        .send({ ...session, startsAt: '2099-08-03T12:00:00Z' })
        .expect(201)
    ).body as Showing;
    const firstPage = await http
      .get('/showings?page=1&limit=1&sort=desc')
      .expect(200);
    expect(firstPage.body).toMatchObject({
      total: 2,
      page: 1,
      limit: 1,
      items: [{ id: later.id }],
    });
    const secondPage = await http
      .get('/showings?page=2&limit=1&sort=desc')
      .expect(200);
    expect(secondPage.body).toMatchObject({
      total: 2,
      page: 2,
      limit: 1,
      items: [{ id: session.id }],
    });
    await http
      .get('/showings?page=3&limit=1')
      .expect(200, { total: 2, page: 3, limit: 1, items: [] });
    for (const query of [
      'page=-1',
      'page=1.1',
      'limit=0',
      'limit=101',
      'limit=2&limit=3',
      'sort=wrong',
      'filmId=not-a-uuid',
    ]) {
      const path = '/showings?' + query;
      const result = await http.get(path).expect(400);
      expect(result.body).toMatchObject({
        statusCode: 400,
        path,
        message: expect.any(Array) as unknown,
      });
    }
  });

  it('keeps all seats free on a partial conflict and releases cancelled seats', async () => {
    const path = '/showings/' + session.id;
    const booking = (
      await http
        .post(path + '/bookings')
        .send({ seats: [first, second] })
        .expect(201)
    ).body as Booking;
    expect(booking.totalPrice).toBe(25000);
    const conflict = await http
      .post(path + '/bookings')
      .send({ seats: [third, second] })
      .expect(409);
    expect(conflict.body).toEqual({
      statusCode: 409,
      message: 'Одне з місць уже заброньоване',
      path: path + '/bookings',
    });
    await http.get('/bookings').expect(200, [booking]);
    await http.get(path + '/bookings').expect(200, [booking]);
    const seats = (await http.get(path + '/seats').expect(200)).body as {
      isBooked: boolean;
    }[];
    expect(seats).toHaveLength(15);
    expect(seats.filter((s) => s.isBooked)).toHaveLength(2);
    expect(seats[14].isBooked).toBe(false);
    await http.delete('/bookings/' + booking.id).expect(204, '');
    await http.delete('/bookings/' + booking.id).expect(404);
    await http
      .post(path + '/bookings')
      .send({ seats: [first, second, third] })
      .expect(201);
  });

  it('rejects duplicates, bad shapes and out-of-bounds seats without writing', async () => {
    for (const seats of [
      [],
      [first, first],
      [{ row: 0, seat: 1 }],
      [{ row: 4, seat: 1 }],
      [{ row: 1, seat: 6 }],
      [{ row: 1, seat: 1.5 }],
      [{}],
      [null],
      [false],
      [[first]],
    ]) {
      await http
        .post('/showings/' + session.id + '/bookings')
        .send({ seats })
        .expect(400);
    }
    await http.get('/bookings').expect(200, []);
  });

  it('allows one of two concurrent requests, with availability scoped to a showing', async () => {
    const path = '/showings/' + session.id + '/bookings';
    const results = await Promise.all(
      [1, 2].map(() => http.post(path).send({ seats: [first] })),
    );
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const other = (
      await http
        .post('/showings')
        .send({ ...session, startsAt: '2099-08-02T16:30:00Z' })
        .expect(201)
    ).body as Showing;
    await http
      .post('/showings/' + other.id + '/bookings')
      .send({ seats: [first] })
      .expect(201);
  });
});
