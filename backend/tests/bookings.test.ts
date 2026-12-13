import request from 'supertest';
import app from '../src/app';
import { prisma, resetDatabase, disconnectDatabase } from './helpers/db';
import { createUserWithToken } from './helpers/auth';
import { daysFromNow, eventPayload } from './helpers/events';

let adminAuth: string;
let userAuth: string;
let otherAuth: string;

beforeEach(async () => {
  await resetDatabase();
  adminAuth = (await createUserWithToken('ADMIN')).auth;
  userAuth = (await createUserWithToken('USER')).auth;
  otherAuth = (await createUserWithToken('USER')).auth;
});
afterAll(disconnectDatabase);

async function createEvent(overrides = {}) {
  const response = await request(app).post('/api/events').set('Authorization', adminAuth).send(eventPayload(overrides));
  return response.body.event as { id: number; price: number; seatsAvailable: number };
}

const book = (eventId: number, body: unknown, auth = userAuth) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send(body as object);

const seatsOf = async (eventId: number) =>
  (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores the booking record and reduces seats', async () => {
    const event = await createEvent({ price: 499.5, seatsAvailable: 10 });

    const response = await book(event.id, { tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      eventId: event.id,
      tickets: 2,
      totalPrice: 999,
      status: 'CONFIRMED',
    });
    expect(new Date(response.body.booking.bookedAt).getTime()).not.toBeNaN();
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('allows booking every remaining seat', async () => {
    const event = await createEvent({ seatsAvailable: 3 });

    const response = await book(event.id, { tickets: 3 });

    expect(response.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('requires authentication', async () => {
    const event = await createEvent();

    const response = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
  });

  it('returns 404 for an unknown event', async () => {
    expect((await book(999999, { tickets: 1 })).status).toBe(404);
  });

  it.each([
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -2 }],
    ['fractional tickets', { tickets: 1.5 }],
    ['a non-numeric ticket count', { tickets: 'two' }],
    ['a missing ticket count', {}],
  ])('rejects %s with 400 and leaves seats unchanged', async (_case, body) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await book(event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBeDefined();
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects more tickets than seats available with 400 and leaves seats unchanged', async () => {
    const event = await createEvent({ seatsAvailable: 2 });

    const response = await book(event.id, { tickets: 3 });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/seats/i);
    expect(await seatsOf(event.id)).toBe(2);
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent({ startsAt: daysFromNow(-1), seatsAvailable: 10 });

    const response = await book(event.id, { tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/started|passed/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('never oversells when bookings arrive at the same time', async () => {
    const event = await createEvent({ seatsAvailable: 5 });

    const results = await Promise.all(Array.from({ length: 10 }, () => book(event.id, { tickets: 1 })));

    const succeeded = results.filter((r) => r.status === 201).length;
    expect(succeeded).toBe(5);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(5);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', adminAuth)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(60);
  });

  it('rejects a normal user with 403', async () => {
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', userAuth)
      .send({ seats: 5 });

    expect(response.status).toBe(403);
  });

  it.each([[0], [-5], [2.5], ['ten']])('rejects seats = %p with 400', async (seats) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', adminAuth)
      .send({ seats });

    expect(response.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await request(app)
      .post('/api/events/999999/add-seats')
      .set('Authorization', adminAuth)
      .send({ seats: 5 });

    expect(response.status).toBe(404);
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only the logged-in user\'s bookings, newest first, with event details', async () => {
    const first = await createEvent({ name: 'First Show' });
    const second = await createEvent({ name: 'Second Show' });
    await book(first.id, { tickets: 1 });
    await book(second.id, { tickets: 2 });
    await book(first.id, { tickets: 4 }, otherAuth);

    const response = await request(app).get('/api/bookings/me').set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);
    expect(response.body.bookings[0]).toMatchObject({ tickets: 2, event: { name: 'Second Show' } });
    expect(response.body.bookings[1]).toMatchObject({ tickets: 1, event: { name: 'First Show' } });
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const event = await createEvent({ price: 1000 });
    await book(event.id, { tickets: 2 });
    await request(app).put(`/api/events/${event.id}`).set('Authorization', adminAuth).send({ price: 5000 });

    const response = await request(app).get('/api/bookings/me').set('Authorization', userAuth);

    expect(response.body.bookings[0].totalPrice).toBe(2000);
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  async function createBooking(tickets = 3) {
    const event = await createEvent({ seatsAvailable: 10 });
    const response = await book(event.id, { tickets });
    return { event, booking: response.body.booking as { id: number } };
  }

  const cancel = (bookingId: number, auth = userAuth) =>
    request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', auth);

  it('cancels the booking and returns its tickets to the event', async () => {
    const { event, booking } = await createBooking(3);

    const response = await cancel(booking.id);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('does not let another user cancel the booking', async () => {
    const { event, booking } = await createBooking(3);

    const response = await cancel(booking.id, otherAuth);

    expect(response.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('does not allow cancelling twice', async () => {
    const { event, booking } = await createBooking(3);
    await cancel(booking.id);

    const response = await cancel(booking.id);

    expect(response.status).toBe(409);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('does not allow cancelling once the event has started', async () => {
    const { event, booking } = await createBooking(3);
    await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(Date.now() - 60_000) } });

    const response = await cancel(booking.id);

    expect(response.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await cancel(999999)).status).toBe(404);
  });
});
