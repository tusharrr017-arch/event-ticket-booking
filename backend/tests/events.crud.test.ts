import request from 'supertest';
import app from '../src/app';
import { prisma, resetDatabase, disconnectDatabase } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { daysFromNow, eventPayload } from './helpers/events';

let adminAuth: string;
let userAuth: string;

beforeEach(async () => {
  await resetDatabase();
  adminAuth = (await createUserWithToken('ADMIN')).auth;
  userAuth = (await createUserWithToken('USER')).auth;
});
afterAll(disconnectDatabase);

const createEvent = (overrides = {}) =>
  request(app).post('/api/events').set('Authorization', adminAuth).send(eventPayload(overrides));

describe('POST /api/events', () => {
  it('lets an admin create an event and returns 201', async () => {
    const payload = eventPayload({ code: 'CP-2027' });
    const response = await request(app).post('/api/events').set('Authorization', adminAuth).send(payload);

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      code: 'CP-2027',
      name: payload.name,
      venue: payload.venue,
      category: 'concert',
      price: 2500,
      seatsAvailable: 100,
    });
    expect(response.body.event.id).toEqual(expect.any(Number));
  });

  it('rejects a normal user with 403', async () => {
    const response = await request(app).post('/api/events').set('Authorization', userAuth).send(eventPayload());

    expect(response.status).toBe(403);
  });

  it('rejects an unauthenticated request with 401', async () => {
    const response = await request(app).post('/api/events').send(eventPayload());

    expect(response.status).toBe(401);
  });

  it('rejects a duplicate event code with 409', async () => {
    await createEvent({ code: 'DUP-1' });
    const response = await createEvent({ code: 'DUP-1' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/code/i);
  });

  it.each([
    ['a missing name', { name: '' }],
    ['an unknown category', { category: 'circus' }],
    ['a negative price', { price: -1 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['fractional seats', { seatsAvailable: 2.5 }],
    ['an invalid date', { startsAt: 'not-a-date' }],
  ])('rejects %s with 400', async (_case, overrides) => {
    const response = await createEvent(overrides);

    expect(response.status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });

  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ code: 'LATER', startsAt: daysFromNow(20) });
    await createEvent({ code: 'SOON', startsAt: daysFromNow(2) });
    await createEvent({ code: 'PAST', startsAt: daysFromNow(-1) });

    const response = await request(app).get('/api/events').set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update an event', async () => {
    const created = await createEvent({ code: 'UPD-1' });

    const response = await request(app)
      .put(`/api/events/${created.body.event.id}`)
      .set('Authorization', adminAuth)
      .send({ name: 'Renamed Show', price: 1999.5 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ code: 'UPD-1', name: 'Renamed Show', price: 1999.5 });
  });

  it('allows keeping the same code on the same event', async () => {
    const created = await createEvent({ code: 'SAME-1' });

    const response = await request(app)
      .put(`/api/events/${created.body.event.id}`)
      .set('Authorization', adminAuth)
      .send({ code: 'SAME-1' });

    expect(response.status).toBe(200);
  });

  it('rejects changing to a code that another event uses with 409', async () => {
    await createEvent({ code: 'TAKEN' });
    const other = await createEvent({ code: 'OTHER' });

    const response = await request(app)
      .put(`/api/events/${other.body.event.id}`)
      .set('Authorization', adminAuth)
      .send({ code: 'TAKEN' });

    expect(response.status).toBe(409);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await request(app).put('/api/events/999999').set('Authorization', adminAuth).send({ name: 'X' });

    expect(response.status).toBe(404);
  });

  it('rejects a normal user with 403', async () => {
    const created = await createEvent();
    const response = await request(app)
      .put(`/api/events/${created.body.event.id}`)
      .set('Authorization', userAuth)
      .send({ name: 'Hacked' });

    expect(response.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event and returns 204', async () => {
    const created = await createEvent();

    const response = await request(app).delete(`/api/events/${created.body.event.id}`).set('Authorization', adminAuth);

    expect(response.status).toBe(204);
    expect(await prisma.event.findUnique({ where: { id: created.body.event.id } })).toBeNull();
  });

  it('returns 404 for an unknown event', async () => {
    const response = await request(app).delete('/api/events/999999').set('Authorization', adminAuth);

    expect(response.status).toBe(404);
  });

  it('rejects a normal user with 403', async () => {
    const created = await createEvent();
    const response = await request(app).delete(`/api/events/${created.body.event.id}`).set('Authorization', userAuth);

    expect(response.status).toBe(403);
  });
});
