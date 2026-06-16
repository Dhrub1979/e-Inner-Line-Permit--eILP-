import 'dotenv/config';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { InitPermits1750000000000 } from './migrations/1750000000000-InitPermits';

/**
 * TypeORM DataSource used by the migration CLI (see package.json scripts).
 * The application builds its own connection in DatabaseModule.
 */
export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [join(__dirname, 'entities', '*.entity.{ts,js}')],
  migrations: [InitPermits1750000000000],
  synchronize: false,
});
