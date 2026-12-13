import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, createUser } from '../helpers/factories';

const DAY = 24 * 60 * 60 * 1000;

const newEvent = {
  code: 'ROCK-001',
  name: 'Rock Night',
  venue: 'Hitex Hall',
  category: 'CONCERT',
  startsAt: new Date(Date.now() + 7 * DAY).toISOString(),
  price: 499.5,
  seatsAvailable: 100,
};

async function actors() {
  const { user: admin } = await createUser({ role: 'ADMIN' });
  const { user } = await createUser();
  return { adminAuth: bearer(admin), userAuth: bearer(user), user };
}

describe('authentication and roles', () => {
  it.each([
    ['no token', undefined],
    ['a garbage token', 'Bearer not.a.jwt'],
  ])('rejects %s with 401', async (_label, header) => {
    const req = request(app).get('/api/events');
    const res = header ? await req.set('Authorization', header) : await req;

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it.each([
    ['post', '/api/events'],
    ['put', '/api/events/x'],
    ['delete', '/api/events/x'],
  ] as const)('forbids a USER on %s %s with 403', async (method, path) => {
    const { userAuth } = await actors();
    const res = await request(app)[method](path).set('Authorization', userAuth).send(newEvent);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('POST /api/events', () => {
  const post = (auth: string, body: object) =>
    request(app).post('/api/events').set('Authorization', auth).send(body);

  it('lets an admin create an event', async () => {
    const { adminAuth } = await actors();
    const res = await post(adminAuth, newEvent);

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      code: 'ROCK-001',
      name: 'Rock Night',
      venue: 'Hitex Hall',
      category: 'CONCERT',
      price: 499.5,
      seatsAvailable: 100,
    });
    expect(new Date(res.body.event.startsAt).toISOString()).toBe(newEvent.startsAt);
    expect(res.body.event.id).toEqual(expect.any(String));
  });

  it('rejects a duplicate event code with 409', async () => {
    const { adminAuth } = await actors();
    await createEvent({ code: 'ROCK-001' });

    const res = await post(adminAuth, newEvent);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    expect(await prisma.event.count()).toBe(1);
  });

  it.each([
    ['a missing name', { name: undefined }],
    ['an unknown category', { category: 'PARTY' }],
    ['a negative price', { price: -1 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['fractional seats', { seatsAvailable: 2.5 }],
    ['an invalid date', { startsAt: 'tomorrow-ish' }],
  ])('rejects %s with 400', async (_label, patch) => {
    const { adminAuth } = await actors();
    const res = await post(adminAuth, { ...newEvent, ...patch });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await prisma.event.count()).toBe(0);
  });
});

describe('GET /api/events', () => {
  it('returns only upcoming events, soonest first', async () => {
    const { userAuth } = await actors();
    await createEvent({ code: 'LATER', startsAt: new Date(Date.now() + 9 * DAY) });
    await createEvent({ code: 'PAST', startsAt: new Date(Date.now() - DAY) });
    await createEvent({ code: 'SOON', startsAt: new Date(Date.now() + 2 * DAY) });

    const res = await request(app).get('/api/events').set('Authorization', userAuth);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });
});

describe('PUT /api/events/:id', () => {
  const put = (id: string, auth: string, body: object) =>
    request(app).put(`/api/events/${id}`).set('Authorization', auth).send(body);

  it('updates the given fields', async () => {
    const { adminAuth } = await actors();
    const event = await createEvent();

    const res = await put(event.id, adminAuth, { name: 'New Name', price: 750 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ name: 'New Name', price: 750 });
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).name).toBe('New Name');
  });

  it('allows an event to keep its own code', async () => {
    const { adminAuth } = await actors();
    const event = await createEvent();

    const res = await put(event.id, adminAuth, { code: event.code, venue: 'New Venue' });

    expect(res.status).toBe(200);
    expect(res.body.event.venue).toBe('New Venue');
  });

  it("rejects another event's code with 409", async () => {
    const { adminAuth } = await actors();
    await createEvent({ code: 'A' });
    const second = await createEvent({ code: 'B' });

    const res = await put(second.id, adminAuth, { code: 'A' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('never changes seats (add-seats, booking and cancel own that)', async () => {
    const { adminAuth } = await actors();
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await put(event.id, adminAuth, { name: 'Renamed', seatsAvailable: 5 });

    expect(res.status).toBe(200);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(100);
  });

  it('returns 404 for an unknown event', async () => {
    const { adminAuth } = await actors();
    const res = await put('missing-id', adminAuth, { name: 'X' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it.each([
    ['an empty body', {}],
    ['a negative price', { price: -1 }],
  ])('rejects %s with 400', async (_label, body) => {
    const { adminAuth } = await actors();
    const event = await createEvent();
    const res = await put(event.id, adminAuth, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('DELETE /api/events/:id', () => {
  const del = (id: string, auth: string) =>
    request(app).delete(`/api/events/${id}`).set('Authorization', auth);

  it('deletes an event with no bookings', async () => {
    const { adminAuth } = await actors();
    const event = await createEvent();

    const res = await del(event.id, adminAuth);

    expect(res.status).toBe(204);
    expect(await prisma.event.count()).toBe(0);
  });

  it('blocks deletion with 409 when the event has bookings', async () => {
    const { adminAuth, user } = await actors();
    const event = await createEvent();
    await prisma.booking.create({
      data: { userId: user.id, eventId: event.id, tickets: 1, unitPrice: 500, totalPrice: 500 },
    });

    const res = await del(event.id, adminAuth);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    expect(await prisma.event.count()).toBe(1);
  });

  it('returns 404 for an unknown event', async () => {
    const { adminAuth } = await actors();
    const res = await del('missing-id', adminAuth);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});
