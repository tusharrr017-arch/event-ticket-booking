import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { api } from '../api/client';
import { EventsPage } from './EventsPage';
import { loginAs, renderWithProviders } from '../test/renderWithProviders';
import { makeBooking, makeEvent } from '../test/fixtures';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: { ...actual.api, listEvents: vi.fn(), searchEvents: vi.fn(), bookEvent: vi.fn() },
  };
});

const rock = makeEvent({ id: 1, code: 'ROCK', name: 'Rock Night' });
const ipl = makeEvent({ id: 2, code: 'IPL', name: 'IPL Final', category: 'sports' });

beforeEach(() => {
  vi.clearAllMocks();
  loginAs('USER');
  vi.mocked(api.listEvents).mockResolvedValue([rock, ipl]);
});

describe('EventsPage', () => {
  it('lists upcoming events', async () => {
    renderWithProviders(<EventsPage />);

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'IPL Final' })).toBeInTheDocument();
  });

  it('shows placeholder tickets, marked busy, while events load', async () => {
    vi.mocked(api.listEvents).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<EventsPage />);

    const placeholder = screen.getByText('Loading events').closest('[aria-busy]');
    expect(placeholder).toHaveAttribute('aria-busy', 'true');
    expect(placeholder!.querySelectorAll('[data-skeleton="ticket"]')).toHaveLength(4);
  });

  it('searches with the chosen filters and shows the results', async () => {
    vi.mocked(api.searchEvents).mockResolvedValue([ipl]);
    renderWithProviders(<EventsPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByLabelText(/search/i), 'final');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'sports');
    await userEvent.type(screen.getByLabelText(/max price/i), '4000');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(api.searchEvents).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'final', category: 'sports', maxPrice: '4000' }),
    );
    expect(await screen.findByRole('heading', { name: 'IPL Final' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Rock Night' })).not.toBeInTheDocument();
  });

  it('explains when no events match', async () => {
    vi.mocked(api.searchEvents).mockResolvedValue([]);
    renderWithProviders(<EventsPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByLabelText(/search/i), 'opera');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
  });

  it('books an event and confirms it', async () => {
    vi.mocked(api.bookEvent).mockResolvedValue(makeBooking({ event: rock, tickets: 1 }));
    renderWithProviders(<EventsPage />);

    const ticket = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('article')!;
    await userEvent.click(within(ticket).getByRole('button', { name: /book/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/booked 1 ticket for rock night/i);
    expect(api.listEvents).toHaveBeenCalledTimes(2);
  });
});
