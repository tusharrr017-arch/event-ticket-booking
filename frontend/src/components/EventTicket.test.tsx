import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { EventTicket } from './EventTicket';
import { daysFromNow, makeEvent } from '../test/fixtures';

describe('EventTicket', () => {
  it('shows the event details and price', () => {
    render(<EventTicket event={makeEvent()} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Arijit Singh Live' })).toBeInTheDocument();
    expect(screen.getByText('DY Patil Stadium, Mumbai')).toBeInTheDocument();
    expect(screen.getByText(/3,499/)).toBeInTheDocument();
    expect(screen.getByText('Concert')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is pressed', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventTicket event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('warns when only a few seats are left', () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 3 })} onBook={vi.fn()} />);

    expect(screen.getByText(/only 3 left/i)).toBeInTheDocument();
  });

  it('disables booking when the event is sold out', () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables booking when the event has already started', () => {
    render(<EventTicket event={makeEvent({ startsAt: daysFromNow(-1) })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
