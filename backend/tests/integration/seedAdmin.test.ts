import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { seedAdmin } from '../../src/seed/seedAdmin';
import { createUser } from '../helpers/factories';

const input = { name: 'Site Admin', email: 'Admin@Example.com', password: 'Admin#12345' };
const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password });

describe('seedAdmin', () => {
  it('creates an ADMIN with a hashed password who can log in', async () => {
    await seedAdmin(prisma, input);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(stored.role).toBe('ADMIN');
    expect(stored.passwordHash).not.toBe(input.password);
    const res = await login('admin@example.com', input.password);
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
  });

  it('is idempotent: running twice leaves one admin', async () => {
    await seedAdmin(prisma, input);
    await seedAdmin(prisma, input);

    expect(await prisma.user.count()).toBe(1);
  });

  it('promotes an existing user without changing their password', async () => {
    const { user, password } = await createUser({ email: 'admin@example.com' });

    await seedAdmin(prisma, input);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(stored.id).toBe(user.id);
    expect(stored.role).toBe('ADMIN');
    expect((await login('admin@example.com', password)).status).toBe(200);
  });

  it('rejects a password shorter than 8 characters and creates nothing', async () => {
    await expect(seedAdmin(prisma, { ...input, password: 'short' })).rejects.toThrow(/password/i);

    expect(await prisma.user.count()).toBe(0);
  });
});