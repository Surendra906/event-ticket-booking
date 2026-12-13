import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../../src/app';
import { createUser } from '../helpers/factories';

const login = (body: object) =>
  request(app).post('/api/auth/login').send(body);

const decode = (token: string) =>
  jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;

describe('POST /api/auth/login', () => {
  it('returns a signed JWT and the user for valid credentials', async () => {
    const { user, password } = await createUser({ email: 'asha@example.com' });

    const res = await login({ email: 'asha@example.com', password });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
      role: 'USER',
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');

    const payload = decode(res.body.token);
    expect(payload.sub).toBe(user.id);
    expect(payload.role).toBe('USER');
    expect(payload.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it('puts the ADMIN role in the token for an admin account', async () => {
    const { password } = await createUser({ email: 'admin@example.com', role: 'ADMIN' });

    const res = await login({ email: 'admin@example.com', password });

    expect(res.status).toBe(200);
    expect(decode(res.body.token).role).toBe('ADMIN');
  });

  it('matches the email ignoring letter case', async () => {
    const { password } = await createUser({ email: 'asha@example.com' });

    const res = await login({ email: 'ASHA@Example.com', password });

    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
    await createUser({ email: 'asha@example.com' });

    const res = await login({ email: 'asha@example.com', password: 'WrongPass123' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.body).not.toHaveProperty('token');
  });

  it('answers an unknown email exactly like a wrong password', async () => {
    const { password } = await createUser({ email: 'known@example.com' });

    const wrongPassword = await login({ email: 'known@example.com', password: 'WrongPass123' });
    const unknownEmail = await login({ email: 'ghost@example.com', password });

    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it.each([
    ['a missing email', { password: 'Passw0rd!23' }],
    ['a missing password', { email: 'asha@example.com' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await login(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
