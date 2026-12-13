import { Event } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { Prisma } from '@prisma/client';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from '../validation/event.schemas';
import { eventRepository, EventRepository } from '../repositories/event.repository';

export interface PublicEvent {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

/** Converts the database row to the API shape (Decimal price becomes a number). */
export function toPublicEvent(event: Event): PublicEvent {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    price: Number(event.price),
    seatsAvailable: event.seatsAvailable,
  };
}

export function createEventService(events: EventRepository = eventRepository) {
  async function getOrThrow(id: number): Promise<Event> {
    const event = Number.isInteger(id) ? await events.findById(id) : null;
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }
    return event;
  }

  async function assertCodeIsFree(code: string, exceptId?: number): Promise<void> {
    const existing = await events.findByCode(code);
    if (existing && existing.id !== exceptId) {
      throw new AppError(409, 'EVENT_CODE_TAKEN', `Event code "${code}" is already in use`);
    }
  }

  return {
    getOrThrow,

    async listUpcoming(now: Date = new Date()): Promise<PublicEvent[]> {
      const upcoming = await events.findMany({ startsAt: { gt: now } });
      return upcoming.map(toPublicEvent);
    },

    async search(filters: SearchEventsInput, now: Date = new Date()): Promise<PublicEvent[]> {
      // Search only ever returns upcoming events.
      const startsAt: Prisma.DateTimeFilter = { gt: now };
      const where: Prisma.EventWhereInput = { startsAt };

      if (filters.name) where.name = { contains: filters.name, mode: 'insensitive' };
      if (filters.venue) where.venue = { contains: filters.venue, mode: 'insensitive' };
      if (filters.category) where.category = filters.category;

      if (filters.from !== undefined) startsAt.gte = filters.from;
      if (filters.to !== undefined) startsAt.lte = filters.to;

      // Checked against undefined so that a price bound of 0 still applies.
      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        where.price = { gte: filters.minPrice, lte: filters.maxPrice };
      }

      const matches = await events.findMany(where);
      return matches.map(toPublicEvent);
    },

    async create(input: CreateEventInput): Promise<PublicEvent> {
      await assertCodeIsFree(input.code);
      return toPublicEvent(await events.create(input));
    },

    async update(id: number, input: UpdateEventInput): Promise<PublicEvent> {
      await getOrThrow(id);
      if (input.code !== undefined) {
        await assertCodeIsFree(input.code, id);
      }
      return toPublicEvent(await events.update(id, input));
    },

    async addSeats(id: number, seats: number): Promise<PublicEvent> {
      await getOrThrow(id);
      return toPublicEvent(await events.update(id, { seatsAvailable: { increment: seats } }));
    },

    async remove(id: number): Promise<void> {
      await getOrThrow(id);
      await events.delete(id);
    },
  };
}

export const eventService = createEventService();
