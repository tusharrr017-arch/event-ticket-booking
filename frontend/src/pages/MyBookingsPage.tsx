import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Booking } from '../api/types';
import { categoryStub, formatDateTime, formatPrice, hasStarted, ticketDate } from '../lib/format';
import { FormError } from '../components/AuthCard';
import { BookingSkeleton } from '../components/Skeletons';

function BookingRow({ booking, onCancel }: { booking: Booking; onCancel: (id: number) => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);
  const { event } = booking;
  const { day, month } = ticketDate(event.startsAt);
  const isCancelled = booking.status === 'CANCELLED';
  const canCancel = !isCancelled && !hasStarted(event);

  async function confirmCancel() {
    setWorking(true);
    try {
      await onCancel(booking.id);
    } finally {
      setWorking(false);
      setConfirming(false);
    }
  }

  return (
    <article
      className={`flex overflow-hidden rounded-xl border border-line bg-white shadow-[0_4px_14px_-6px_rgba(28,27,46,0.15)] ${
        isCancelled ? 'opacity-60' : ''
      }`}
    >
      <div className={`flex w-16 shrink-0 flex-col items-center justify-center text-white ${isCancelled ? 'bg-muted' : categoryStub[event.category]}`}>
        <span className="font-display text-2xl font-extrabold leading-none">{day}</span>
        <span className="mt-1 font-display text-sm font-bold leading-none">{month}</span>
      </div>
      <div className="perforation w-3 shrink-0 bg-white" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 md:flex-1">
          <h3 className={`font-display text-lg font-bold leading-tight ${isCancelled ? 'line-through decoration-1' : ''}`}>
            {event.name}
          </h3>
          <p className="truncate text-sm text-muted">
            {event.venue}, {formatDateTime(event.startsAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="text-sm">
          <p className="font-display text-lg font-bold">{formatPrice(booking.totalPrice)}</p>
          <p className="text-muted">
            {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}
          </p>
        </div>
        <span className={`text-sm font-medium ${isCancelled ? 'text-muted' : 'text-ink'}`}>
          {isCancelled ? 'Cancelled' : 'Confirmed'}
        </span>
        {canCancel &&
          (confirming ? (
            <div className="flex items-center gap-2">
              <button type="button" className="btn-danger px-3 py-1.5" onClick={confirmCancel} disabled={working}>
                {working ? 'Cancelling…' : 'Yes, cancel'}
              </button>
              <button type="button" className="text-sm font-medium text-muted hover:text-ink" onClick={() => setConfirming(false)}>
                Keep booking
              </button>
            </div>
          ) : (
            <button type="button" className="btn-quiet px-3 py-1.5" onClick={() => setConfirming(true)}>
              Cancel booking
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .myBookings()
      .then(setBookings)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Could not load your bookings');
        setBookings([]);
      });
  }, []);

  async function cancel(id: number) {
    setError(null);
    try {
      const updated = await api.cancelBooking(id);
      setBookings((current) => current?.map((b) => (b.id === id ? { ...b, status: updated.status } : b)) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel the booking');
    }
  }

  return (
    <>
      <h1 className="font-display text-5xl font-extrabold tracking-tight">My bookings</h1>
      <p className="mt-2 text-muted">Tickets you have booked. You can cancel any time before the event starts.</p>

      <div className="mt-6">
        <FormError message={error} />
      </div>

      {bookings === null ? (
        <div className="mt-4 space-y-3" aria-busy="true">
          <span className="sr-only">Loading bookings</span>
          {Array.from({ length: 3 }, (_, i) => (
            <BookingSkeleton key={i} />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line bg-white/60 p-10 text-center">
          <p className="font-display text-xl font-bold">No bookings yet.</p>
          <p className="mt-1 text-muted">Find something you'd like to see and book it in a few taps.</p>
          <Link to="/" className="btn-primary mt-5">Browse events</Link>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} onCancel={cancel} />
          ))}
        </div>
      )}
    </>
  );
}
