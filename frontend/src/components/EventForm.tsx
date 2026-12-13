import { FormEvent, useState } from 'react';
import { CATEGORIES, Category, EventInput, EventItem } from '../api/types';
import { categoryLabel } from '../lib/format';
import { FormError } from './AuthCard';

/** Converts an ISO string to the "YYYY-MM-DDTHH:mm" local value a datetime-local input expects. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface Props {
  event?: EventItem;
  onSubmit: (input: EventInput) => Promise<void>;
  onClose: () => void;
}

/** Slide-over form used for both creating and editing an event. */
export function EventForm({ event, onSubmit, onClose }: Props) {
  const isEdit = Boolean(event);
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: (event?.category ?? 'concert') as Category,
    startsAt: event ? toLocalInput(event.startsAt) : '',
    price: event ? String(event.price) : '',
    seatsAvailable: event ? String(event.seatsAvailable) : '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [field]: e.target.value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.startsAt) {
      setError('Choose a date and time.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the event');
    } finally {
      setSaving(false);
    }
  }

  const field = (id: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`ef-${id}`} className="label">{label}</label>
      <input id={`ef-${id}`} className="input" required value={form[id]} onChange={set(id)} {...props} />
    </div>
  );

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-ink/30" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        className="flex h-full w-full max-w-md animate-[slidein_200ms_ease-out] flex-col overflow-y-auto bg-paper p-8 text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} className="self-end text-sm font-medium text-muted hover:text-ink">
          Close
        </button>
        <h2 id="event-form-title" className="mt-4 font-display text-3xl font-bold tracking-tight">
          {isEdit ? 'Edit event' : 'New event'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-4">
            {field('code', 'Event code', { placeholder: 'CONC-003' })}
            <div>
              <label htmlFor="ef-category" className="label">Category</label>
              <select id="ef-category" className="input" value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{categoryLabel(c)}</option>
                ))}
              </select>
            </div>
          </div>
          {field('name', 'Name')}
          {field('venue', 'Venue', { placeholder: 'Venue, City' })}
          {field('startsAt', 'Date and time', { type: 'datetime-local' })}
          <div className="grid grid-cols-2 gap-4">
            {field('price', 'Ticket price', { type: 'number', min: 0, step: 'any' })}
            {field('seatsAvailable', 'Seats', { type: 'number', min: 0, step: 1 })}
          </div>
          <FormError message={error} />
          <button type="submit" className="btn-primary w-full py-3" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}
          </button>
        </form>
      </div>
    </div>
  );
}
