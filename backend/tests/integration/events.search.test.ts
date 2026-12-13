import request from 'supertest';
import { app } from '../../src/app';
import { bearer } from '../helpers/auth';
import { createEvent, createUser } from '../helpers/factories';

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);
const codes = (res: { body: { events: { code: string }[] } }) => res.body.events.map((e) => e.code);

async function seed() {
  await createEvent({ code: 'A', name: 'Rock Night', venue: 'Hitex Hall', category: 'CONCERT', startsAt: inDays(2), price: 500 });
  await createEvent({ code: 'B', name: 'Tech Summit', venue: 'HICC Hyderabad', category: 'CONFERENCE', startsAt: inDays(5), price: 1500 });
  await createEvent({ code: 'C', name: 'Cricket Final', venue: 'Uppal Stadium', category: 'SPORTS', startsAt: inDays(10), price: 800 });
  await createEvent({ code: 'D', name: 'Old Gig', venue: 'Hitex Hall', category: 'CONCERT', startsAt: inDays(-3), price: 300 });
  return bearer((await createUser()).user);
}
const search = (auth: string, query: Record<string, string> = {}) =>
  request(app).get('/api/events/search').set('Authorization', auth).query(query);

describe('GET /api/events/search', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/events/search')).status).toBe(401);
  });

  it('returns upcoming events, soonest first, when no filters are given', async () => {
    const res = await search(await seedOnce());
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['A', 'B', 'C']);
  });

  it('filters by name, case-insensitive contains', async () => {
    expect(codes(await search(await seedOnce(), { name: 'rock' }))).toEqual(['A']);
  });

  it('filters by venue and still hides past events', async () => {
    expect(codes(await search(await seedOnce(), { venue: 'hitex' }))).toEqual(['A']);
    expect(codes(await search(await seedOnce(), { venue: 'hicc' }))).toEqual(['B']);
  });

  it('filters by category', async () => {
    expect(codes(await search(await seedOnce(), { category: 'SPORTS' }))).toEqual(['C']);
  });

  it('filters by inclusive price range', async () => {
    const res = await search(await seedOnce(), { minPrice: '800', maxPrice: '1500' });
    expect(codes(res)).toEqual(['B', 'C']);
  });

  it('filters by date range', async () => {
    const res = await search(await seedOnce(), { from: inDays(3).toISOString(), to: inDays(6).toISOString() });
    expect(codes(res)).toEqual(['B']);
  });

  it('includes past events when a date range is given', async () => {
    const res = await search(await seedOnce(), { from: inDays(-5).toISOString(), to: inDays(-1).toISOString() });
    expect(codes(res)).toEqual(['D']);
  });

  it('combines filters with AND', async () => {
    const res = await search(await seedOnce(), { category: 'CONCERT', maxPrice: '600' });
    expect(codes(res)).toEqual(['A']);
  });

  it.each([
    ['a non-numeric minPrice', { minPrice: 'abc' }],
    ['an unknown category', { category: 'PARTY' }],
    ['an invalid date', { from: 'nope' }],
    ['an inverted price range', { minPrice: '10', maxPrice: '5' }],
    ['an inverted date range', { from: inDays(5).toISOString(), to: inDays(1).toISOString() }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(await seedOnce(), query);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});