import bcrypt from 'bcryptjs';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../src/db/prisma';

export const DEFAULT_PASSWORD = 'Passw0rd!23';

interface UserOverrides {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
}

/** Inserts a user straight into the DB, bypassing the API, so tests can create admins. */
export async function createUser(overrides: UserOverrides = {}) {
  const { password = DEFAULT_PASSWORD, ...rest } = overrides;
  const user = await prisma.user.create({
    data: {
      name: 'Test User',
      email: `user-${Math.random().toString(36).slice(2)}@example.com`,
      role: 'USER',
      ...rest,
      passwordHash: await bcrypt.hash(password, 4),
    },
  });
  return { user, password };
}
