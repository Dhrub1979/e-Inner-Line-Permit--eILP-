import type { MigrationInterface, QueryRunner } from 'typeorm';

export class GateAndIncidents1750000001000 implements MigrationInterface {
  name = 'GateAndIncidents1750000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "gate_events_direction_enum" AS ENUM ('ENTRY','EXIT');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "gate_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "permitId" uuid NOT NULL,
        "applicantName" character varying NOT NULL,
        "gateId" character varying NOT NULL,
        "direction" "gate_events_direction_enum" NOT NULL,
        "officerId" character varying NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_gate_events_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_gate_events_permitId" ON "gate_events" ("permitId")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "incidents" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "permitId" character varying,
        "location" character varying NOT NULL,
        "nature" character varying NOT NULL,
        "actionTaken" text NOT NULL,
        "reportedBy" character varying NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_incidents_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "incidents"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_gate_events_permitId"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "gate_events"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "gate_events_direction_enum"`);
  }
}
