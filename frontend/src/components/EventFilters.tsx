import { FormEvent, useState } from 'react';
import { CATEGORIES, SearchFilters } from '../api/types';
import { categoryLabel } from '../lib/format';

const EMPTY: SearchFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export function EventFilters({ onSearch, onReset }: { onSearch: (f: SearchFilters) => void; onReset: () => void }) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY);
  const [showMore, setShowMore] = useState(false);

  const set = (field: keyof SearchFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((current) => ({ ...current, [field]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    onSearch(filters);
  }

  function reset() {
    setFilters(EMPTY);
    onReset();
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-white p-4 text-ink">
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto]">
        <div>
          <label htmlFor="f-name" className="sr-only">Search</label>
          <input id="f-name" className="input" placeholder="Search events" value={filters.name} onChange={set('name')} />
        </div>
        <div>
          <label htmlFor="f-category" className="sr-only">Category</label>
          <select id="f-category" className="input" value={filters.category} onChange={set('category')}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{categoryLabel(c)}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">Search</button>
          <button type="button" className="btn-quiet" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}>
            {showMore ? 'Fewer filters' : 'More filters'}
          </button>
        </div>
      </div>

      <div className={`${showMore ? 'grid' : 'hidden'} mt-4 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-5`}>
        <div>
          <label htmlFor="f-venue" className="label">Venue</label>
          <input id="f-venue" className="input" placeholder="City or venue" value={filters.venue} onChange={set('venue')} />
        </div>
        <div>
          <label htmlFor="f-from" className="label">From</label>
          <input id="f-from" type="date" className="input" value={filters.from} onChange={set('from')} />
        </div>
        <div>
          <label htmlFor="f-to" className="label">To</label>
          <input id="f-to" type="date" className="input" value={filters.to} onChange={set('to')} />
        </div>
        <div>
          <label htmlFor="f-min" className="label">Min price</label>
          <input id="f-min" type="number" min={0} className="input" value={filters.minPrice} onChange={set('minPrice')} />
        </div>
        <div>
          <label htmlFor="f-max" className="label">Max price</label>
          <input id="f-max" type="number" min={0} className="input" value={filters.maxPrice} onChange={set('maxPrice')} />
        </div>
        <button type="button" onClick={reset} className="justify-self-start text-sm font-medium text-action hover:underline">
          Clear filters
        </button>
      </div>
    </form>
  );
}
