import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';

const validUser = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  password: 'Passw0rd!23',
};

const register = (body: object) =>
  request(app).post('/api/auth/register').send(body);

describe('POST /api/auth/register', () => {
  it('creates a USER and returns it without any password data', async () => {
    const res = await register(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
      role: 'USER',
    });
    expect(res.body.user.id).toEqual(expect.any(String));
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('stores a hashed password, never the plain text', async () => {
    await register(validUser);

    const stored = await prisma.user.findUniqueOrThrow({
      where: { email: validUser.email },
    });
    expect(stored.passwordHash).not.toBe(validUser.password);
    expect(stored.passwordHash.length).toBeGreaterThan(20);
  });

  it('ignores a role sent by the client, so nobody self-registers as admin', async () => {
    const res = await register({ ...validUser, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');

    const stored = await prisma.user.findUniqueOrThrow({
      where: { email: validUser.email },
    });
    expect(stored.role).toBe('USER');
  });

  it('rejects a duplicate email with 409, ignoring letter case', async () => {
    await register(validUser);

    const res = await register({ ...validUser, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
    expect(await prisma.user.count()).toBe(1);
  });

  it.each([
    ['a missing name', { email: validUser.email, password: validUser.password }],
    ['an invalid email', { ...validUser, email: 'not-an-email' }],
    ['a password shorter than 8 characters', { ...validUser, password: 'short' }],
  ])('rejects %s with 400 and saves nothing', async (_label, body) => {
    const res = await register(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await prisma.user.count()).toBe(0);
  });
});
