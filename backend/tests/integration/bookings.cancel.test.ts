import request from 'supertest';
import { Prisma } from '@prisma/client';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, createUser } from '../helpers/factories';

const DAY = 24 * 60 * 60 * 1000;

async function setup(
  eventOver: Partial<Prisma.EventUncheckedCreateInput> = {},
  bookingOver: Partial<Prisma.BookingUncheckedCreateInput> = {},
) {
  const { user } = await createUser();
  const event = await createEvent({ seatsAvailable: 8, ...eventOver });
  const booking = await prisma.booking.create({
    data: { userId: user.id, eventId: event.id, tickets: 2, unitPrice: 500, totalPrice: 1000, ...bookingOver },
  });
  return { user, event, booking };
}

const cancel = (id: string, auth: string) =>
  request(app).post(`/api/bookings/${id}/cancel`).set('Authorization', auth);
const seatsOf = async (id: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;
const statusOf = async (id: string) =>
  (await prisma.booking.findUniqueOrThrow({ where: { id } })).status;

describe('POST /api/bookings/:id/cancel', () => {
  it('requires authentication', async () => {
    const { booking } = await setup();
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`);
    expect(res.status).toBe(401);
  });

  it('lets the owner cancel: marks CANCELLED and returns the tickets', async () => {
    const { user, event, booking } = await setup();
    const res = await cancel(booking.id, bearer(user));
    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id: booking.id, status: 'CANCELLED' });
    expect(res.body.booking.cancelledAt).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(10);
    expect(await statusOf(booking.id)).toBe('CANCELLED');
  });

  it.each([
    ['another user', 'USER'],
    ['an admin', 'ADMIN'],
  ] as const)('forbids %s with 403 and changes nothing', async (_label, role) => {
    const { event, booking } = await setup();
    const { user: other } = await createUser({ role });
    const res = await cancel(booking.id, bearer(other));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(await statusOf(booking.id)).toBe('CONFIRMED');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('returns 404 for an unknown booking', async () => {
    const { user } = await createUser();
    const res = await cancel('missing-id', bearer(user));
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
  });

  it('rejects an already cancelled booking with 409 and returns no seats', async () => {
    const { user, event, booking } = await setup({}, { status: 'CANCELLED', cancelledAt: new Date() });
    const res = await cancel(booking.id, bearer(user));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('cannot be cancelled twice through the API; seats come back once', async () => {
    const { user, event, booking } = await setup();
    const first = await cancel(booking.id, bearer(user));
    const second = await cancel(booking.id, bearer(user));
    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects cancelling after the event started with 409 and changes nothing', async () => {
    const { user, event, booking } = await setup({ startsAt: new Date(Date.now() - DAY) });
    const res = await cancel(booking.id, bearer(user));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await statusOf(booking.id)).toBe('CONFIRMED');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('returns seats exactly once when 5 cancels race', async () => {
    const { user, event, booking } = await setup();
    const results = await Promise.all(Array.from({ length: 5 }, () => cancel(booking.id, bearer(user))));
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(4);
    expect(await seatsOf(event.id)).toBe(10);
  });
});
