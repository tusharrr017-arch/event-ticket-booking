import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Booking, EventItem, SearchFilters } from '../api/types';
import { EventTicket } from '../components/EventTicket';
import { EventFilters } from '../components/EventFilters';
import { BookingPanel } from '../components/BookingPanel';
import { FormError } from '../components/AuthCard';
import { TicketSkeleton } from '../components/Skeletons';

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [filters, setFilters] = useState<SearchFilters | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const load = useCallback(async (activeFilters: SearchFilters | null) => {
    setError(null);
    try {
      setEvents(activeFilters ? await api.searchEvents(activeFilters) : await api.listEvents());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load events');
      setEvents([]);
    }
  }, []);

  useEffect(() => {
    load(filters);
  }, [filters, load]);

  function handleBooked(booking: Booking) {
    setSelected(null);
    setConfirmation(
      `Booked ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} for ${booking.event.name}.`,
    );
    load(filters);
  }

  return (
    <>
      <h1 className="font-display text-5xl font-extrabold tracking-tight sm:text-6xl">What's on</h1>
      <p className="mt-2 text-muted">Concerts, conferences, matches and plays you can book right now.</p>

      <div className="mt-8">
        <EventFilters onSearch={(f) => setFilters({ ...f })} onReset={() => setFilters(null)} />
      </div>

      {confirmation && (
        <p role="status" className="mt-6 flex items-center justify-between rounded-md border-l-4 border-action bg-white px-4 py-3 text-sm text-ink shadow-[0_1px_0_#E6E3EC]">
          <span>{confirmation}</span>
          <Link to="/bookings" className="font-medium text-action hover:underline">View my bookings</Link>
        </p>
      )}

      <div className="mt-6">
        <FormError message={error} />
      </div>

      {events === null ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2" aria-busy="true">
          <span className="sr-only">Loading events</span>
          {Array.from({ length: 4 }, (_, i) => (
            <TicketSkeleton key={i} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line p-10 text-center">
          <p className="font-display text-xl font-bold">No events match those filters.</p>
          <p className="mt-1 text-muted">Try a wider date range or clear the filters.</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {events.map((event) => (
            <EventTicket key={event.id} event={event} onBook={setSelected} />
          ))}
        </div>
      )}

      {selected && <BookingPanel event={selected} onClose={() => setSelected(null)} onBooked={handleBooked} />}
    </>
  );
}
