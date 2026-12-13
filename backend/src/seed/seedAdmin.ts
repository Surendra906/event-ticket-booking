import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

export interface SeedAdminInput {
  name: string;
  email: string;
  password: string;
}

/** Idempotent: creates the admin, or promotes an existing user without touching their password. */
export async function seedAdmin(db: PrismaClient, { name, email, password }: SeedAdminInput): Promise<void> {
  if (password.length < 8) throw new Error('Admin password must be at least 8 characters');
  const normalized = email.trim().toLowerCase();
  await db.user.upsert({
    where: { email: normalized },
    update: { role: 'ADMIN' },
    create: { name, email: normalized, passwordHash: await bcrypt.hash(password, 10), role: 'ADMIN' },
  });
}