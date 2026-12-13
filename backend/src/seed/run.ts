import 'dotenv/config';
import { prisma } from '../db/prisma';
import { seedAdmin } from './seedAdmin';

async function main() {
  const { ADMIN_NAME = 'Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
  await seedAdmin(prisma, { name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  console.log(`Admin ready: ${ADMIN_EMAIL}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());