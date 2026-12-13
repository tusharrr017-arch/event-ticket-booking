import { Booking, BookingStatus, Event, Prisma } from '@prisma/client';
import prisma from '../db/prisma';

// Competing bookings for the same event queue up on the row lock, and the
// database may be remote, so allow more than Prisma's 2s/5s defaults.
const TRANSACTION_OPTIONS = { maxWait: 20_000, timeout: 20_000 };

export type BookingWithEvent = Booking & { event: Event };

export const bookingRepository = {
  /**
   * Decrements seats and records the booking in one transaction.
   * The seat update only matches while enough seats remain and the event
   * has not started, so concurrent bookings can never oversell: the database
   * locks the row and re-checks the condition for each update.
   * Returns null when the conditional update matched nothing.
   */
  async bookAtomically(params: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: Prisma.Decimal;
    now: Date;
  }): Promise<BookingWithEvent | null> {
    const { userId, eventId, tickets, totalPrice, now } = params;
    return prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets }, startsAt: { gt: now } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (updated.count === 0) return null;

      return tx.booking.create({
        data: { userId, eventId, tickets, totalPrice },
        include: { event: true },
      });
    }, TRANSACTION_OPTIONS);
  },

  findById(id: number): Promise<BookingWithEvent | null> {
    return prisma.booking.findUnique({ where: { id }, include: { event: true } });
  },

  findByUser(userId: number): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    });
  },

  /**
   * Marks a confirmed booking as cancelled and returns its tickets in one
   * transaction. Matching on status CONFIRMED means two simultaneous cancel
   * requests cannot both return the seats.
   */
  async cancelAtomically(booking: Booking): Promise<BookingWithEvent | null> {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.booking.updateMany({
        where: { id: booking.id, status: BookingStatus.CONFIRMED },
        data: { status: BookingStatus.CANCELLED },
      });
      if (updated.count === 0) return null;

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return tx.booking.findUnique({ where: { id: booking.id }, include: { event: true } });
    }, TRANSACTION_OPTIONS);
  },
};

export type BookingRepository = typeof bookingRepository;
