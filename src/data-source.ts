import 'reflect-metadata';
import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { databaseOptions, validate } from './config/database';

const dataSource = new DataSource(
  databaseOptions(new ConfigService(validate(process.env))),
);
export default dataSource;
