import 'dotenv/config';
import { DataSource } from 'typeorm';
import { GateEvent } from './entities/gate-event.entity';
import { Incident } from './entities/incident.entity';
import { Permit } from './entities/permit.entity';
import { InitPermits1750000000000 } from './migrations/1750000000000-InitPermits';
import { GateAndIncidents1750000001000 } from './migrations/1750000001000-GateAndIncidents';

/**
 * TypeORM DataSource used by the migration CLI and the seed script.
 * The application builds its own connection in DatabaseModule.
 */
export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Permit, GateEvent, Incident],
  migrations: [InitPermits1750000000000, GateAndIncidents1750000001000],
  synchronize: false,
});
