/* eslint-disable */
/**
 * Demo data seeder.
 *   pnpm --filter api run seed
 *
 * Populates permits (varied statuses, overstays, a watchlist hit, backdated
 * dates for charts), gate events, incidents, and a few MinIO documents.
 * Resets the permits/gate_events/incidents tables first so re-runs are clean.
 */
import 'reflect-metadata';
import { Client as MinioClient } from 'minio';
import dataSource from '../src/infrastructure/database/data-source';
import {
  Permit,
  PermitStatus,
  type StatusHistoryEntry,
} from '../src/infrastructure/database/entities/permit.entity';
import {
  GateDirection,
  GateEvent,
} from '../src/infrastructure/database/entities/gate-event.entity';
import { Incident } from '../src/infrastructure/database/entities/incident.entity';

const FALLBACK_USER = 'ce98c2c5-b14c-4869-abef-53624b7e18be';
const KC = process.env.KEYCLOAK_BASE ?? 'http://localhost:8081';

const GATES = [
  'Hollongi (Itanagar)', 'Banderdewa', 'Bhalukpong', 'Ruksin', 'Bomdila',
  'Tezu', 'Roing', 'Pasighat', 'Seppa', 'Tawang', 'Namsai', 'Aalo',
];
const PURPOSES = ['Tourism', 'Business', 'Employment', 'Education', 'Medical', 'Official'];
const NATIONALITIES = ['Indian', 'Indian', 'Indian', 'Nepali', 'Bhutanese', 'British', 'American', 'German'];
const FIRST = ['Asha', 'Tana', 'Rohit', 'Mary', 'David', 'Priya', 'Kenjum', 'Linda', 'Arjun', 'Mei', 'Hage', 'John', 'Sara', 'Bomge', 'Nabam', 'Yuki'];
const LAST = ['Devi', 'Riba', 'Sharma', 'Lego', 'Smith', 'Doley', 'Bagang', 'Taro', 'Mengu', 'Lin', 'Kojee', 'Doe', 'Khan', 'Pertin', 'Tada', 'Sato'];

const rand = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const aadhaar = () =>
  Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('');
const dateStr = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};
const iso = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString();
};

const HAPPY: PermitStatus[] = [
  PermitStatus.SUBMITTED,
  PermitStatus.UNDER_REVIEW,
  PermitStatus.POLICE_VERIFIED,
  PermitStatus.APPROVED,
  PermitStatus.ACTIVE,
];

function buildHistory(target: PermitStatus, createdOffset: number): StatusHistoryEntry[] {
  const chain =
    target === PermitStatus.REJECTED
      ? [PermitStatus.SUBMITTED, PermitStatus.UNDER_REVIEW, PermitStatus.REJECTED]
      : HAPPY.slice(0, HAPPY.indexOf(target) + 1);
  return chain.map((status, i) => ({
    status,
    timestamp: iso(createdOffset + i),
    note: i === 0 ? 'Application submitted' : `Moved to ${status}`,
    actor: i === 0 ? undefined : 'seed-officer',
  }));
}

async function getUserSub(): Promise<string> {
  try {
    const tokRes = await fetch(
      `${KC}/realms/master/protocol/openid-connect/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: 'admin-cli',
          username: 'admin',
          password: 'admin',
          grant_type: 'password',
        }),
      },
    );
    const tok = (await tokRes.json()) as { access_token?: string };
    if (!tok.access_token) return FALLBACK_USER;
    const usersRes = await fetch(
      `${KC}/admin/realms/eilp/users?username=testuser`,
      { headers: { Authorization: `Bearer ${tok.access_token}` } },
    );
    const users = (await usersRes.json()) as Array<{ id: string }>;
    return users[0]?.id ?? FALLBACK_USER;
  } catch {
    return FALLBACK_USER;
  }
}

async function run() {
  await dataSource.initialize();
  const permitRepo = dataSource.getRepository(Permit);
  const eventRepo = dataSource.getRepository(GateEvent);
  const incidentRepo = dataSource.getRepository(Incident);

  const userId = await getUserSub();
  console.log(`Seeding for citizen userId=${userId}`);

  await dataSource.query(
    'TRUNCATE TABLE permits, gate_events, incidents RESTART IDENTITY',
  );

  const plan: Array<[PermitStatus, number]> = [
    [PermitStatus.SUBMITTED, 4],
    [PermitStatus.UNDER_REVIEW, 4],
    [PermitStatus.POLICE_VERIFIED, 3],
    [PermitStatus.APPROVED, 5],
    [PermitStatus.ACTIVE, 4],
    [PermitStatus.REJECTED, 3],
  ];

  const saved: Permit[] = [];

  for (const [status, count] of plan) {
    for (let i = 0; i < count; i++) {
      const overstay =
        (status === PermitStatus.APPROVED && i < 2) ||
        (status === PermitStatus.ACTIVE && i < 1);
      const watchlist = status === PermitStatus.UNDER_REVIEW && i === 0;
      const createdOffset = -randInt(1, 89);

      const name = watchlist
        ? 'Suspect Tara'
        : `${rand(FIRST)} ${rand(LAST)}`;

      const entryDate = overstay ? dateStr(-25) : dateStr(randInt(0, 20));
      const exitDate = overstay
        ? dateStr(-randInt(1, 12))
        : dateStr(randInt(30, 120));

      const permit = permitRepo.create({
        userId,
        applicantName: name,
        dob: dateStr(-randInt(7000, 20000)),
        gender: rand(['male', 'female', 'other']),
        nationality: rand(NATIONALITIES),
        aadhaarNumber: aadhaar(),
        travelDetails: {
          entryDate,
          exitDate,
          purpose: rand(PURPOSES),
          entryGate: rand(GATES),
        },
        sponsorDetails: {
          sponsorName: `${rand(FIRST)} ${rand(LAST)}`,
          sponsorAddress: `${rand(GATES)}, Arunachal Pradesh`,
          relationship: rand(['Family', 'Friend', 'Employer', 'Colleague']),
          sponsorContact: `+91 9${randInt(100000000, 999999999)}`,
        },
        status,
        watchlistHit: watchlist,
        statusHistory: buildHistory(status, createdOffset),
      });

      const record = await permitRepo.save(permit);
      await dataSource.query(
        'UPDATE permits SET "createdAt" = $1, "updatedAt" = $1 WHERE id = $2',
        [iso(createdOffset), record.id],
      );
      saved.push(record);
    }
  }
  console.log(`Created ${saved.length} permits`);

  // Gate events for approved / active permits
  let eventCount = 0;
  for (const p of saved) {
    if (p.status === PermitStatus.APPROVED || p.status === PermitStatus.ACTIVE) {
      await eventRepo.save(
        eventRepo.create({
          permitId: p.id,
          applicantName: p.applicantName,
          gateId: p.travelDetails.entryGate,
          direction: GateDirection.ENTRY,
          officerId: 'seed-gate-officer',
        }),
      );
      eventCount += 1;
      if (Math.random() > 0.5) {
        await eventRepo.save(
          eventRepo.create({
            permitId: p.id,
            applicantName: p.applicantName,
            gateId: p.travelDetails.entryGate,
            direction: GateDirection.EXIT,
            officerId: 'seed-gate-officer',
          }),
        );
        eventCount += 1;
      }
    }
  }
  console.log(`Created ${eventCount} gate events`);

  // Incidents
  const incidents = [
    { location: 'Banderdewa Gate', nature: 'Overstay detained', actionTaken: 'Notice issued, escorted to office' },
    { location: 'Bomdila Gate', nature: 'Document mismatch', actionTaken: 'Referred for verification' },
    { location: 'Pasighat Gate', nature: 'Watchlist alert', actionTaken: 'Held pending police clearance' },
  ];
  for (const inc of incidents) {
    await incidentRepo.save(
      incidentRepo.create({ ...inc, reportedBy: 'seed-dtf' }),
    );
  }
  console.log(`Created ${incidents.length} incidents`);

  // Demo documents in MinIO (best-effort)
  try {
    const minio = new MinioClient({
      endPoint: process.env.MINIO_ENDPOINT ?? 'localhost',
      port: Number(process.env.MINIO_PORT ?? 9000),
      useSSL: process.env.MINIO_USE_SSL === 'true',
      accessKey: process.env.MINIO_ACCESS_KEY ?? 'admin',
      secretKey: process.env.MINIO_SECRET_KEY ?? 'minio_dev_password',
    });
    const bucket = process.env.MINIO_BUCKET ?? 'eilp-documents';
    if (!(await minio.bucketExists(bucket))) await minio.makeBucket(bucket);

    let docCount = 0;
    for (const p of saved.filter((x) => x.status === PermitStatus.APPROVED).slice(0, 3)) {
      const buf = Buffer.from(`Demo passport scan for ${p.applicantName}`, 'utf8');
      const key = `permits/${p.id}/passport/seed-${p.id}.txt`;
      await minio.putObject(bucket, key, buf, buf.length, {
        'Content-Type': 'text/plain',
      });
      p.documents = [
        {
          id: `seed-${p.id}`,
          category: 'passport',
          objectKey: key,
          fileName: 'passport.txt',
          contentType: 'text/plain',
          size: buf.length,
          uploadedAt: new Date().toISOString(),
        },
      ];
      await permitRepo.save(p);
      docCount += 1;
    }
    console.log(`Uploaded ${docCount} demo documents to MinIO`);
  } catch (err) {
    console.warn('MinIO seeding skipped:', (err as Error).message);
  }

  await dataSource.destroy();
  console.log('✅ Seed complete.');
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
