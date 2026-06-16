import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InitPermits1750000000000 } from './migrations/1750000000000-InitPermits';

/**
 * Infrastructure adapter: PostgreSQL via TypeORM.
 * Schema is managed by migrations (not synchronize). Set DB_MIGRATIONS_RUN=true
 * to auto-apply pending migrations on boot (convenient for local dev).
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: config.get<string>('DB_SYNCHRONIZE') === 'true',
        migrations: [InitPermits1750000000000],
        migrationsRun: config.get<string>('DB_MIGRATIONS_RUN') === 'true',
        logging: config.get<string>('DB_LOGGING') === 'true',
        retryAttempts: 5,
        retryDelay: 3000,
      }),
    }),
  ],
})
export class DatabaseModule {}
