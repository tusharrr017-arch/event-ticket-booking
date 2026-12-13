import type { Category, EventItem } from '../api/types';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 });

export const formatPrice = (amount: number) => rupees.format(amount);

export function ticketDate(iso: string) {
  const date = new Date(iso);
  return {
    day: date.toLocaleDateString('en-IN', { day: 'numeric' }),
    month: date.toLocaleDateString('en-IN', { month: 'short' }),
    weekdayTime: `${date.toLocaleDateString('en-IN', { weekday: 'short' })} ${date
      .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
      .toLowerCase()}`,
  };
}

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const hasStarted = (event: Pick<EventItem, 'startsAt'>, now = new Date()) => new Date(event.startsAt) <= now;

export const categoryLabel = (category: Category) => category.charAt(0).toUpperCase() + category.slice(1);

/** Solid stub colour per category; the colour itself tells you the kind of event. */
export const categoryStub: Record<Category, string> = {
  concert: 'bg-concert',
  conference: 'bg-conference',
  sports: 'bg-sports',
  theatre: 'bg-theatre',
};
