import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { EventInput, EventItem } from '../api/types';
import { categoryLabel, categoryStub, formatDateTime, formatPrice } from '../lib/format';
import { EventForm } from '../components/EventForm';
import { FormError } from '../components/AuthCard';
import { AdminRowSkeleton } from '../components/Skeletons';

type Editing = { mode: 'create' } | { mode: 'edit'; event: EventItem } | null;

function AdminRow({
  event,
  onEdit,
  onAddSeats,
  onDelete,
}: {
  event: EventItem;
  onEdit: () => void;
  onAddSeats: (seats: number) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [addingSeats, setAddingSeats] = useState(false);
  const [seats, setSeats] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function submitSeats(e: FormEvent) {
    e.preventDefault();
    await onAddSeats(Number(seats));
    setSeats('');
    setAddingSeats(false);
  }

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 px-5 py-4 md:flex md:items-center md:gap-x-6">
      <span className={`h-10 w-1.5 shrink-0 rounded-full ${categoryStub[event.category]}`} aria-hidden="true" />
      <div className="min-w-0 md:flex-1">
        <h3 className="font-display text-lg font-bold leading-tight">{event.name}</h3>
        <p className="truncate text-sm text-muted">
          <span className="font-medium text-ink">{event.code}</span>
          {'  '}
          {categoryLabel(event.category)}, {event.venue}, {formatDateTime(event.startsAt)}
        </p>
      </div>
      <div className="text-right text-sm md:text-left">
        <p className="font-bold">{formatPrice(event.price)}</p>
        <p className="text-muted">{event.seatsAvailable} seats</p>
      </div>

      <div className="col-span-3 flex flex-wrap items-center gap-2 md:col-span-1">
        {addingSeats ? (
          <form onSubmit={submitSeats} className="flex items-center gap-2">
            <label htmlFor={`seats-${event.id}`} className="sr-only">Seats to add</label>
            <input
              id={`seats-${event.id}`}
              type="number"
              min={1}
              step={1}
              required
              autoFocus
              className="input w-20 py-1.5"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
            />
            <button type="submit" className="btn-primary px-3 py-1.5">Add</button>
            <button type="button" className="text-sm text-muted hover:text-ink" onClick={() => setAddingSeats(false)}>
              Close
            </button>
          </form>
        ) : confirmingDelete ? (
          <>
            <button type="button" className="btn-danger px-3 py-1.5" onClick={onDelete}>Yes, delete</button>
            <button type="button" className="text-sm text-muted hover:text-ink" onClick={() => setConfirmingDelete(false)}>
              Keep
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn-quiet px-3 py-1.5" onClick={onEdit}>Edit</button>
            <button type="button" className="btn-quiet px-3 py-1.5" onClick={() => setAddingSeats(true)}>Add seats</button>
            <button type="button" className="px-2 py-1.5 text-sm font-medium text-muted hover:text-ink" onClick={() => setConfirmingDelete(true)}>
              Delete
            </button>
          </>
        )}
      </div>
    </li>
  );
}

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listEvents()
      .then(setEvents)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Could not load events');
        setEvents([]);
      });
  }, []);

  const replace = (updated: EventItem) =>
    setEvents((current) => current?.map((e) => (e.id === updated.id ? updated : e)) ?? null);

  async function save(input: EventInput) {
    if (editing?.mode === 'edit') {
      replace(await api.updateEvent(editing.event.id, input));
    } else {
      const created = await api.createEvent(input);
      setEvents((current) =>
        [...(current ?? []), created].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      );
    }
    setEditing(null);
  }

  // Row actions report failures at the top of the page instead of throwing.
  const guarded = (action: () => Promise<void>) => async () => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-extrabold tracking-tight">Manage events</h1>
          <p className="mt-2 text-muted">Add, edit or remove upcoming events and top up seats.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setEditing({ mode: 'create' })}>
          New event
        </button>
      </div>

      <div className="mt-6">
        <FormError message={error} />
      </div>

      {events === null ? (
        <ul
          aria-busy="true"
          className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white shadow-[0_4px_14px_-6px_rgba(28,27,46,0.15)]"
        >
          <li className="sr-only">Loading events</li>
          {Array.from({ length: 5 }, (_, i) => (
            <AdminRowSkeleton key={i} />
          ))}
        </ul>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line bg-white/60 p-10 text-center">
          <p className="font-display text-xl font-bold">No upcoming events.</p>
          <p className="mt-1 text-muted">Create one and it will appear on the events page straight away.</p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white shadow-[0_4px_14px_-6px_rgba(28,27,46,0.15)]">
          {events.map((event) => (
            <AdminRow
              key={event.id}
              event={event}
              onEdit={() => setEditing({ mode: 'edit', event })}
              onAddSeats={(seats) => guarded(async () => replace(await api.addSeats(event.id, seats)))()}
              onDelete={guarded(async () => {
                await api.deleteEvent(event.id);
                setEvents((current) => current?.filter((e) => e.id !== event.id) ?? null);
              })}
            />
          ))}
        </ul>
      )}

      {editing && (
        <EventForm
          event={editing.mode === 'edit' ? editing.event : undefined}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
