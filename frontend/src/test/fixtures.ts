import type { Booking, EventItem } from '../api/types';

const DAY = 24 * 60 * 60 * 1000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY).toISOString();

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    code: 'CONC-001',
    name: 'Arijit Singh Live',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    startsAt: daysFromNow(10),
    price: 3499,
    seatsAvailable: 120,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  const event = overrides.event ?? makeEvent();
  return {
    id: 1,
    eventId: event.id,
    tickets: 2,
    totalPrice: event.price * 2,
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    event,
    ...overrides,
  };
}
