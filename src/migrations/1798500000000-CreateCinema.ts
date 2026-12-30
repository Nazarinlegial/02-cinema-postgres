import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCinema1798500000000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`CREATE TABLE films (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title varchar NOT NULL,
 duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
 release_year integer NOT NULL CHECK (release_year > 0)
 )`);
    await runner.query(`CREATE TABLE halls (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name varchar NOT NULL UNIQUE,
 rows integer NOT NULL CHECK (rows > 0),
 seats_per_row integer NOT NULL CHECK (seats_per_row > 0)
 )`);
    await runner.query(`CREATE TABLE showings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 film_id uuid NOT NULL REFERENCES films(id),
 hall_id uuid NOT NULL REFERENCES halls(id),
 starts_at timestamptz NOT NULL,
 price integer NOT NULL CHECK (price > 0)
 )`);
    await runner.query(`CREATE TABLE bookings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 showing_id uuid NOT NULL REFERENCES showings(id),
 total_price integer NOT NULL CHECK (total_price > 0),
 created_at timestamptz NOT NULL DEFAULT now()
 )`);
    await runner.query(`CREATE TABLE booking_seats (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
 showing_id uuid NOT NULL REFERENCES showings(id),
 "row" integer NOT NULL CHECK ("row" > 0),
 seat integer NOT NULL CHECK (seat > 0)
 )`);
    await runner.query(
      'CREATE UNIQUE INDEX uq_showing_seat ON booking_seats (showing_id, "row", seat)',
    );
  }
  async down(runner: QueryRunner) {
    await runner.query(
      'DROP TABLE booking_seats, bookings, showings, halls, films',
    );
  }
}
