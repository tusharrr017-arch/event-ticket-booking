import { Event, Prisma } from '@prisma/client';
import prisma from '../db/prisma';

export const eventRepository = {
  findById(id: number): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  },

  findByCode(code: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { code } });
  },

  findMany(where: Prisma.EventWhereInput): Promise<Event[]> {
    return prisma.event.findMany({ where, orderBy: { startsAt: 'asc' } });
  },

  create(data: Prisma.EventCreateInput): Promise<Event> {
    return prisma.event.create({ data });
  },

  update(id: number, data: Prisma.EventUpdateInput): Promise<Event> {
    return prisma.event.update({ where: { id }, data });
  },

  delete(id: number): Promise<Event> {
    return prisma.event.delete({ where: { id } });
  },
};

export type EventRepository = typeof eventRepository;
