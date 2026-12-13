import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { api, ApiError } from '../api/client';
import { BookingPanel } from './BookingPanel';
import { makeBooking, makeEvent } from '../test/fixtures';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { ...actual.api, bookEvent: vi.fn() } };
});

const event = makeEvent({ id: 7, price: 500, seatsAvailable: 4 });

function setTickets(value: string) {
  const input = screen.getByLabelText(/tickets/i);
  return userEvent.clear(input).then(() => userEvent.type(input, value));
}

describe('BookingPanel', () => {
  it('starts at one ticket and updates the total as the count changes', async () => {
    render(<BookingPanel event={event} onClose={vi.fn()} onBooked={vi.fn()} />);

    expect(screen.getByLabelText(/tickets/i)).toHaveValue(1);
    await setTickets('3');

    expect(screen.getByText(/1,500/)).toBeInTheDocument();
  });

  it('books the chosen number of tickets and reports the booking', async () => {
    const booking = makeBooking({ event, tickets: 2 });
    vi.mocked(api.bookEvent).mockResolvedValue(booking);
    const onBooked = vi.fn();
    render(<BookingPanel event={event} onClose={vi.fn()} onBooked={onBooked} />);

    await setTickets('2');
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(api.bookEvent).toHaveBeenCalledWith(7, 2);
    expect(onBooked).toHaveBeenCalledWith(booking);
  });

  it('stops a request for more tickets than seats available', async () => {
    render(<BookingPanel event={event} onClose={vi.fn()} onBooked={vi.fn()} />);

    await setTickets('5');
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/only 4 seats/i);
    expect(api.bookEvent).not.toHaveBeenCalled();
  });

  it('shows the server message when booking fails', async () => {
    vi.mocked(api.bookEvent).mockRejectedValue(new ApiError('This event has already started', 400));
    render(<BookingPanel event={event} onClose={vi.fn()} onBooked={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has already started');
  });
});
