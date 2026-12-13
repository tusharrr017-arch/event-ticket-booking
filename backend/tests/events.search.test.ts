import request from 'supertest';
import app from '../src/app';
import { resetDatabase, disconnectDatabase } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { daysFromNow, eventPayload } from './helpers/events';

let userAuth: string;

// One shared fixture set: these tests only read, so seed once.
beforeAll(async () => {
  await resetDatabase();
  const { auth: adminAuth } = await createUserWithToken('ADMIN');
  userAuth = (await createUserWithToken('USER')).auth;

  const fixtures = [
    eventPayload({ code: 'ROCK', name: 'Rock Night', venue: 'NSCI Dome, Mumbai', category: 'concert', price: 1500, startsAt: daysFromNow(5) }),
    eventPayload({ code: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Frog, Pune', category: 'concert', price: 800, startsAt: daysFromNow(15) }),
    eventPayload({ code: 'TECH', name: 'React India Conf', venue: 'Goa Convention Centre', category: 'conference', price: 5000, startsAt: daysFromNow(25) }),
    eventPayload({ code: 'IPL', name: 'IPL Final', venue: 'Wankhede Stadium, Mumbai', category: 'sports', price: 3000, startsAt: daysFromNow(40) }),
    eventPayload({ code: 'OLD', name: 'Rock Reunion', venue: 'NSCI Dome, Mumbai', category: 'concert', price: 1200, startsAt: daysFromNow(-3) }),
  ];
  for (const payload of fixtures) {
    await request(app).post('/api/events').set('Authorization', adminAuth).send(payload);
  }
});
afterAll(disconnectDatabase);

const search = (query: Record<string, string | number>) =>
  request(app).get('/api/events/search').query(query).set('Authorization', userAuth);

const codes = (response: request.Response) => response.body.events.map((e: { code: string }) => e.code);

describe('GET /api/events/search', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(401);
  });

  it('matches part of the name, ignoring case, and skips past events', async () => {
    const response = await search({ name: 'rock' });

    expect(response.status).toBe(200);
    expect(codes(response)).toEqual(['ROCK']);
  });

  it('matches part of the venue', async () => {
    expect(codes(await search({ venue: 'mumbai' }))).toEqual(['ROCK', 'IPL']);
  });

  it('filters by category', async () => {
    expect(codes(await search({ category: 'concert' }))).toEqual(['ROCK', 'JAZZ']);
  });

  it('filters by a date range', async () => {
    expect(codes(await search({ from: daysFromNow(10), to: daysFromNow(30) }))).toEqual(['JAZZ', 'TECH']);
  });

  it('filters by a price range, inclusive of both ends', async () => {
    expect(codes(await search({ minPrice: 800, maxPrice: 3000 }))).toEqual(['ROCK', 'JAZZ', 'IPL']);
  });

  it('combines filters', async () => {
    expect(codes(await search({ category: 'concert', maxPrice: 1000 }))).toEqual(['JAZZ']);
  });

  it('returns every upcoming event when no filter is given', async () => {
    expect(codes(await search({}))).toEqual(['ROCK', 'JAZZ', 'TECH', 'IPL']);
  });

  it.each([
    ['an unknown category', { category: 'circus' }],
    ['a non-numeric price', { minPrice: 'cheap' }],
    ['an invalid date', { from: 'someday' }],
  ])('rejects %s with 400', async (_case, query) => {
    expect((await search(query)).status).toBe(400);
  });
});
