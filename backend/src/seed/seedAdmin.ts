import { PrismaClient } from '@prisma/client';

export interface SeedAdminInput {
  name: string;
  email: string;
  password: string;
}

export async function seedAdmin(_db: PrismaClient, _input: SeedAdminInput): Promise<void> {
  throw new Error('not implemented');
}