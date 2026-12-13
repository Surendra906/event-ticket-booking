import { Prisma } from '@prisma/client';
import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, createUser } from '../helpers/factories';

const DAY = 24 * 60 * 60 * 1000;
const makeBooking = (
  userId: string,
  eventId: string,
  over: Partial<Prisma.BookingUncheckedCreateInput> = {},
) =>
  prisma.booking.create({
    data: { userId, eventId, tickets: 1, unitPrice: 500, totalPrice: 500, ...over },
  });

const me = (auth: string) => request(app).get('/api/bookings/me').set('Authorization', auth);

describe('GET /api/bookings/me', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it("lists only the caller's bookings, newest first, with event details", async () => {
    const { user: alice } = await createUser();
    const { user: bob } = await createUser();
    const event = await createEvent({ code: 'EV1', name: 'Rock Night', venue: 'Hitex Hall' });
    const older = await makeBooking(alice.id, event.id, { bookedAt: new Date(Date.now() - 2 * DAY) });
    const newer = await makeBooking(alice.id, event.id, {
      bookedAt: new Date(Date.now() - DAY),
      tickets: 2,
      totalPrice: 1000,
    });
    await makeBooking(bob.id, event.id);

    const res = await me(bearer(alice));
    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b: { id: string }) => b.id)).toEqual([newer.id, older.id]);
    expect(res.body.bookings[0]).toMatchObject({
      tickets: 2,
      unitPrice: 500,
      totalPrice: 1000,
      status: 'CONFIRMED',
      event: { id: event.id, code: 'EV1', name: 'Rock Night', venue: 'Hitex Hall' },
    });
    expect(new Date(res.body.bookings[0].event.startsAt).toISOString()).toBe(event.startsAt.toISOString());
  });

  it('includes cancelled bookings', async () => {
    const { user } = await createUser();
    const event = await createEvent();
    await makeBooking(user.id, event.id, { status: 'CANCELLED', cancelledAt: new Date() });

    const res = await me(bearer(user));
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].status).toBe('CANCELLED');
  });

  it('returns an empty list when the user has no bookings', async () => {
    const { user } = await createUser();
    const res = await me(bearer(user));
    expect(res.status).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });
});
