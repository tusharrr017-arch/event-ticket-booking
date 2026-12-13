import { BookingStatus } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { bookingRepository, BookingRepository, BookingWithEvent } from '../repositories/booking.repository';
import { eventService, PublicEvent, toPublicEvent } from './event.service';

export interface PublicBooking {
  id: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  event: PublicEvent;
}

export function toPublicBooking(booking: BookingWithEvent): PublicBooking {
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    event: toPublicEvent(booking.event),
  };
}

const notEnoughSeats = (available: number) =>
  new AppError(400, 'NOT_ENOUGH_SEATS', `Not enough seats available (only ${available} left)`);

const eventStarted = () => new AppError(400, 'EVENT_STARTED', 'This event has already started');

export function createBookingService(bookings: BookingRepository = bookingRepository) {
  return {
    async book(userId: number, eventId: number, tickets: number, now: Date = new Date()): Promise<PublicBooking> {
      const event = await eventService.getOrThrow(eventId);

      // Fast, friendly checks first; the atomic update below is the real guarantee.
      if (event.startsAt <= now) throw eventStarted();
      if (tickets > event.seatsAvailable) throw notEnoughSeats(event.seatsAvailable);

      // Price is snapshotted now, so later price changes never alter this booking.
      const totalPrice = event.price.mul(tickets);
      const booking = await bookings.bookAtomically({ userId, eventId, tickets, totalPrice, now });
      if (!booking) {
        // Another booking took the seats between our check and the update.
        const latest = await eventService.getOrThrow(eventId);
        throw latest.startsAt <= now ? eventStarted() : notEnoughSeats(latest.seatsAvailable);
      }
      return toPublicBooking(booking);
    },

    async listForUser(userId: number): Promise<PublicBooking[]> {
      return (await bookings.findByUser(userId)).map(toPublicBooking);
    },

    async cancel(userId: number, bookingId: number, now: Date = new Date()): Promise<PublicBooking> {
      const booking = Number.isInteger(bookingId) ? await bookings.findById(bookingId) : null;
      if (!booking) throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      if (booking.userId !== userId) {
        throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own bookings');
      }
      if (booking.status === BookingStatus.CANCELLED) {
        throw new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled');
      }
      if (booking.event.startsAt <= now) {
        throw new AppError(400, 'EVENT_STARTED', 'Bookings cannot be cancelled after the event has started');
      }

      const cancelled = await bookings.cancelAtomically(booking);
      if (!cancelled) throw new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled');
      return toPublicBooking(cancelled);
    },
  };
}

export const bookingService = createBookingService();
