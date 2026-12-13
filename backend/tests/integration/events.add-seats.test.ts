import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, createUser } from '../helpers/factories';

const authFor = async (role: Role) => bearer((await createUser({ role })).user);
const seatsOf = async (id: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;
const addSeats = (id: string, auth: string, body: object) =>
  request(app).post(`/api/events/${id}/add-seats`).set('Authorization', auth).send(body);

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await addSeats(event.id, await authFor('ADMIN'), { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(150);
    expect(await seatsOf(event.id)).toBe(150);
  });

  it('forbids a USER with 403 and changes nothing', async () => {
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await addSeats(event.id, await authFor('USER'), { seats: 50 });

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it.each([
    ['zero', { seats: 0 }],
    ['negative', { seats: -5 }],
    ['fractional', { seats: 2.5 }],
    ['a string', { seats: '10' }],
    ['missing', {}],
  ])('rejects %s seats with 400 and changes nothing', async (_label, body) => {
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await addSeats(event.id, await authFor('ADMIN'), body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await addSeats('missing-id', await authFor('ADMIN'), { seats: 5 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});