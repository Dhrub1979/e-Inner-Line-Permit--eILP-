import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './infrastructure/auth/auth.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { HealthModule } from './presentation/health/health.module';
import { MeModule } from './presentation/me/me.module';
import { PermitsModule } from './presentation/permits/permits.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    HealthModule,
    MeModule,
    PermitsModule,
  ],
})
export class AppModule {}
