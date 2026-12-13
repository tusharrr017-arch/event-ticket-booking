import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { api, ApiError } from '../api/client';
import { MyBookingsPage } from './MyBookingsPage';
import { loginAs, renderWithProviders } from '../test/renderWithProviders';
import { daysFromNow, makeBooking, makeEvent } from '../test/fixtures';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { ...actual.api, myBookings: vi.fn(), cancelBooking: vi.fn() } };
});

const upcoming = makeBooking({
  id: 11,
  tickets: 2,
  totalPrice: 6998,
  event: makeEvent({ id: 1, name: 'Arijit Singh Live' }),
});
const cancelled = makeBooking({
  id: 12,
  status: 'CANCELLED',
  event: makeEvent({ id: 2, name: 'IPL Final', category: 'sports' }),
});
const past = makeBooking({
  id: 13,
  event: makeEvent({ id: 3, name: 'Old Comedy Night', category: 'theatre', startsAt: daysFromNow(-2) }),
});

const rowFor = async (name: string) => (await screen.findByRole('heading', { name })).closest('article')!;

beforeEach(() => {
  vi.clearAllMocks();
  loginAs('USER');
  vi.mocked(api.myBookings).mockResolvedValue([upcoming, cancelled, past]);
});

describe('MyBookingsPage', () => {
  it('lists the user\'s bookings with tickets, total and status', async () => {
    renderWithProviders(<MyBookingsPage />);

    const row = await rowFor('Arijit Singh Live');
    expect(within(row).getByText(/2 tickets/i)).toBeInTheDocument();
    expect(within(row).getByText(/6,998/)).toBeInTheDocument();
    expect(within(row).getByText('Confirmed')).toBeInTheDocument();
    expect(within(await rowFor('IPL Final')).getByText('Cancelled')).toBeInTheDocument();
  });

  it('shows placeholder rows, marked busy, while bookings load', async () => {
    vi.mocked(api.myBookings).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<MyBookingsPage />);

    const placeholder = screen.getByText('Loading bookings').closest('[aria-busy]');
    expect(placeholder).toHaveAttribute('aria-busy', 'true');
    expect(placeholder!.querySelectorAll('[data-skeleton="booking"]').length).toBeGreaterThan(0);
  });

  it('offers Cancel only on confirmed bookings for events that have not started', async () => {
    renderWithProviders(<MyBookingsPage />);

    expect(within(await rowFor('Arijit Singh Live')).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    expect(within(await rowFor('IPL Final')).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(within(await rowFor('Old Comedy Night')).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('asks for confirmation, then cancels and shows the booking as cancelled', async () => {
    vi.mocked(api.cancelBooking).mockResolvedValue({ ...upcoming, status: 'CANCELLED' });
    renderWithProviders(<MyBookingsPage />);
    const row = await rowFor('Arijit Singh Live');

    await userEvent.click(within(row).getByRole('button', { name: /cancel booking/i }));
    expect(api.cancelBooking).not.toHaveBeenCalled();
    await userEvent.click(within(row).getByRole('button', { name: /yes, cancel/i }));

    expect(api.cancelBooking).toHaveBeenCalledWith(11);
    expect(await within(row).findByText('Cancelled')).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('lets the user back out of cancelling', async () => {
    renderWithProviders(<MyBookingsPage />);
    const row = await rowFor('Arijit Singh Live');

    await userEvent.click(within(row).getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(within(row).getByRole('button', { name: /keep booking/i }));

    expect(api.cancelBooking).not.toHaveBeenCalled();
    expect(within(row).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
  });

  it('shows the server message when cancelling fails', async () => {
    vi.mocked(api.cancelBooking).mockRejectedValue(
      new ApiError('Bookings cannot be cancelled after the event has started', 400),
    );
    renderWithProviders(<MyBookingsPage />);
    const row = await rowFor('Arijit Singh Live');

    await userEvent.click(within(row).getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(within(row).getByRole('button', { name: /yes, cancel/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot be cancelled/i);
  });

  it('points to the events page when there are no bookings', async () => {
    vi.mocked(api.myBookings).mockResolvedValue([]);
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });
});
