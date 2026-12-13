const DAY = 24 * 60 * 60 * 1000;

export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY).toISOString();

let counter = 0;

/** A valid event payload; override any field per test. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  counter += 1;
  return {
    code: `EVT-${counter}`,
    name: 'Coldplay Live',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    startsAt: daysFromNow(30),
    price: 2500,
    seatsAvailable: 100,
    ...overrides,
  };
}
