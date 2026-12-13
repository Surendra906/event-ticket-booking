import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, createUser } from '../helpers/factories';

const DAY = 24 * 60 * 60 * 1000;
const book = (eventId: string, auth: string, body: object) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send(body);
const seatsOf = async (id: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

describe('POST /api/events/:id/book', () => {
  it('requires authentication', async () => {
    const event = await createEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('books tickets, decrements seats and stores the full booking record', async () => {
    const { user } = await createUser();
    const event = await createEvent({ price: 499.5, seatsAvailable: 10 });
    const before = Date.now();
    const res = await book(event.id, bearer(user), { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      eventId: event.id,
      userId: user.id,
      tickets: 3,
      unitPrice: 499.5,
      totalPrice: 1498.5,
      status: 'CONFIRMED',
    });
    expect(new Date(res.body.booking.bookedAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(await seatsOf(event.id)).toBe(7);
    expect(await prisma.booking.count()).toBe(1);
  });

  it('keeps the price at booking time when the event price changes later', async () => {
    const { user } = await createUser();
    const event = await createEvent({ price: 500 });
    const res = await book(event.id, bearer(user), { tickets: 2 });
    await prisma.event.update({ where: { id: event.id }, data: { price: 900 } });
    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: res.body.booking.id } });
    expect(Number(stored.unitPrice)).toBe(500);
    expect(Number(stored.totalPrice)).toBe(1000);
  });

  it('allows booking exactly the remaining seats, then reports SOLD_OUT', async () => {
    const { user } = await createUser();
    const event = await createEvent({ seatsAvailable: 4 });
    const all = await book(event.id, bearer(user), { tickets: 4 });
    const more = await book(event.id, bearer(user), { tickets: 1 });

    expect(all.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
    expect(more.status).toBe(409);
    expect(more.body.error.code).toBe('SOLD_OUT');
    expect(await prisma.booking.count()).toBe(1);
  });

  it.each([
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -1 }],
    ['fractional', { tickets: 2.5 }],
    ['a string', { tickets: '2' }],
    ['missing', {}],
  ])('rejects %s tickets with 400 and changes nothing', async (_label, body) => {
    const { user } = await createUser();
    const event = await createEvent({ seatsAvailable: 10 });
    const res = await book(event.id, bearer(user), body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects more tickets than seats with 409 NOT_ENOUGH_SEATS and changes nothing', async () => {
    const { user } = await createUser();
    const event = await createEvent({ seatsAvailable: 3 });
    const res = await book(event.id, bearer(user), { tickets: 4 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
    expect(await seatsOf(event.id)).toBe(3);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects a started event with 409 EVENT_STARTED and changes nothing', async () => {
    const { user } = await createUser();
    const event = await createEvent({ startsAt: new Date(Date.now() - DAY), seatsAvailable: 10 });
    const res = await book(event.id, bearer(user), { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('returns 404 for an unknown event', async () => {
    const { user } = await createUser();
    const res = await book('missing-id', bearer(user), { tickets: 1 });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});

describe('concurrent booking', () => {
  it('never oversells: 12 parallel single-ticket bookings for 5 seats', async () => {
    const { user } = await createUser();
    const event = await createEvent({ seatsAvailable: 5 });
    const results = await Promise.all(
      Array.from({ length: 12 }, () => book(event.id, bearer(user), { tickets: 1 })),
    );
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(5);
    expect(statuses.filter((s) => s === 409)).toHaveLength(7);
    expect(await seatsOf(event.id)).toBe(0);
    const total = await prisma.booking.aggregate({ _sum: { tickets: true } });
    expect(total._sum.tickets).toBe(5);
  });
});
