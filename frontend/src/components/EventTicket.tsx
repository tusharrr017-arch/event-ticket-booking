import type { EventItem } from '../api/types';
import { categoryLabel, categoryStub, formatPrice, hasStarted, ticketDate } from '../lib/format';

const LOW_SEATS = 10;

/** An event drawn as a ticket: coloured date stub, tear line, details. */
export function EventTicket({ event, onBook }: { event: EventItem; onBook: (event: EventItem) => void }) {
  const { day, month, weekdayTime } = ticketDate(event.startsAt);
  const stub = categoryStub[event.category];
  const started = hasStarted(event);
  const seats = event.seatsAvailable;
  const unavailableLabel = started ? 'Started' : seats === 0 ? 'Sold out' : null;
  const fewLeft = !unavailableLabel && seats <= LOW_SEATS;

  return (
    <article className="flex overflow-hidden rounded-xl border border-line bg-white shadow-[0_4px_14px_-6px_rgba(28,27,46,0.15)]">
      <div className={`flex w-20 shrink-0 flex-col items-center justify-center px-2 py-4 text-white ${stub}`}>
        <span className="font-display text-4xl font-extrabold leading-none">{day}</span>
        <span className="mt-1 font-display text-lg font-bold leading-none">{month}</span>
        <span className="mt-3 text-center text-xs text-white/85">{weekdayTime}</span>
      </div>
      <div className="perforation w-3 shrink-0 bg-white" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col px-4 py-4">
        <p className="text-sm text-muted">{categoryLabel(event.category)}</p>
        <h3 className="mt-0.5 font-display text-lg font-bold leading-tight tracking-tight">{event.name}</h3>
        <p className="mt-0.5 truncate text-sm text-muted">{event.venue}</p>
        <div className="mt-auto flex items-center gap-3 pt-4">
          <span className="flex items-center gap-1.5">
            <span className="font-display text-lg font-bold">{formatPrice(event.price)}</span>
            {fewLeft && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold text-white ${stub}`}>Only {seats} left</span>
            )}
          </span>
          {!fewLeft && !unavailableLabel && <span className="text-sm text-muted">{seats} seats</span>}
          <button
            type="button"
            className="btn-primary ml-auto px-5 py-2"
            disabled={Boolean(unavailableLabel)}
            onClick={() => onBook(event)}
          >
            {unavailableLabel ?? 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
