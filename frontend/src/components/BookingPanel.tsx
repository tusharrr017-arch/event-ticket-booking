import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import type { Booking, EventItem } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { FormError } from './AuthCard';

interface Props {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

/** Slide-over panel where the user picks a ticket count and confirms. */
export function BookingPanel({ event, onClose, onBooked }: Props) {
  const [tickets, setTickets] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const count = Number(tickets);
  const total = Number.isInteger(count) && count > 0 ? count * event.price : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!Number.isInteger(count) || count < 1) {
      setError('Choose at least 1 ticket.');
      return;
    }
    if (count > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats are available.`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      onBooked(await api.bookEvent(event.id, count));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-ink/30" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        className="flex h-full w-full max-w-md animate-[slidein_200ms_ease-out] flex-col bg-paper p-8 text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} className="self-end text-sm font-medium text-muted hover:text-ink">
          Close
        </button>
        <h2 id="booking-title" className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight">
          {event.name}
        </h2>
        <p className="mt-2 text-muted">{event.venue}</p>
        <p className="text-muted">{formatDateTime(event.startsAt)}</p>

        <form onSubmit={handleSubmit} className="mt-10 space-y-5" noValidate>
          <div>
            <label htmlFor="tickets" className="label">Tickets</label>
            <input
              id="tickets"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              className="input w-32 text-lg"
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
            />
            <p className="mt-1.5 text-sm text-muted">
              {formatPrice(event.price)} each · {event.seatsAvailable} available
            </p>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-5">
            <span className="text-muted">Total</span>
            <span className="font-display text-3xl font-bold">{formatPrice(total)}</span>
          </div>
          <FormError message={error} />
          <button type="submit" className="btn-primary w-full py-3 text-base" disabled={submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </form>
      </div>
    </div>
  );
}
