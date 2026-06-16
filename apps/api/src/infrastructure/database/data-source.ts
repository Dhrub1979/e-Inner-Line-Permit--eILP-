import 'dotenv/config';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { InitPermits1750000000000 } from './migrations/1750000000000-InitPermits';
import { GateAndIncidents1750000001000 } from './migrations/1750000001000-GateAndIncidents';

/**
 * TypeORM DataSource used by the migration CLI (see package.json scripts).
 * The application builds its own connection in DatabaseModule.
 */
export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [join(__dirname, 'entities', '*.entity.{ts,js}')],
  migrations: [InitPermits1750000000000, GateAndIncidents1750000001000],
  synchronize: false,
});
