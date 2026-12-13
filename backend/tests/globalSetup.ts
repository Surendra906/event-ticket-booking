import { execSync } from 'node:child_process';
import dotenv from 'dotenv';
import { assertTestDatabase } from './helpers/assertTestDatabase';

export default async function globalSetup(): Promise<void> {
  dotenv.config({ path: '.env.test' });
  assertTestDatabase(process.env.DATABASE_URL);
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
}
