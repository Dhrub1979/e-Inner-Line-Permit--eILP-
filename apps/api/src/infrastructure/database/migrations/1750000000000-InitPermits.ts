import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitPermits1750000000000 implements MigrationInterface {
  name = 'InitPermits1750000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "permits_status_enum" AS ENUM (
          'DRAFT','SUBMITTED','UNDER_REVIEW','POLICE_VERIFIED','APPROVED','ACTIVE','REJECTED'
        );
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "permits" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" character varying NOT NULL,
        "applicantName" character varying NOT NULL,
        "dob" date NOT NULL,
        "gender" character varying NOT NULL,
        "nationality" character varying NOT NULL,
        "aadhaarNumber" text NOT NULL,
        "travelDetails" jsonb NOT NULL,
        "sponsorDetails" jsonb NOT NULL,
        "status" "permits_status_enum" NOT NULL DEFAULT 'SUBMITTED',
        "watchlistHit" boolean NOT NULL DEFAULT false,
        "statusHistory" jsonb NOT NULL DEFAULT '[]',
        "documents" jsonb NOT NULL DEFAULT '[]',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_permits_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_permits_userId" ON "permits" ("userId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_permits_userId"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "permits"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "permits_status_enum"`);
  }
}
