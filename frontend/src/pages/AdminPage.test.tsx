import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { api, ApiError } from '../api/client';
import { AdminPage } from './AdminPage';
import { loginAs, renderWithProviders } from '../test/renderWithProviders';
import { makeEvent } from '../test/fixtures';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      listEvents: vi.fn(),
      createEvent: vi.fn(),
      updateEvent: vi.fn(),
      deleteEvent: vi.fn(),
      addSeats: vi.fn(),
    },
  };
});

const arijit = makeEvent({ id: 1, code: 'CONC-001', name: 'Arijit Singh Live', seatsAvailable: 100 });
const ipl = makeEvent({ id: 2, code: 'SPRT-001', name: 'IPL Final', category: 'sports', seatsAvailable: 500 });

const rowFor = async (name: string) => (await screen.findByRole('heading', { name })).closest('li')!;

beforeEach(() => {
  vi.clearAllMocks();
  loginAs('ADMIN');
  vi.mocked(api.listEvents).mockResolvedValue([arijit, ipl]);
});

async function fillEventForm(values: Record<string, string>) {
  const dialog = screen.getByRole('dialog');
  for (const [label, value] of Object.entries(values)) {
    const field = within(dialog).getByLabelText(new RegExp(`^${label}$`, 'i'));
    if (field.tagName === 'SELECT') {
      await userEvent.selectOptions(field, value);
    } else if ((field as HTMLInputElement).type === 'datetime-local') {
      fireEvent.change(field, { target: { value } });
    } else {
      await userEvent.clear(field);
      await userEvent.type(field, value);
    }
  }
}

describe('AdminPage', () => {
  it('lists events with their code and seats', async () => {
    renderWithProviders(<AdminPage />);

    const row = await rowFor('Arijit Singh Live');
    expect(within(row).getByText('CONC-001')).toBeInTheDocument();
    expect(within(row).getByText(/100 seats/)).toBeInTheDocument();
    expect(await rowFor('IPL Final')).toBeInTheDocument();
  });

  it('shows placeholder rows, marked busy, while events load', async () => {
    vi.mocked(api.listEvents).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<AdminPage />);

    const placeholder = screen.getByText('Loading events').closest('[aria-busy]');
    expect(placeholder).toHaveAttribute('aria-busy', 'true');
    expect(placeholder!.querySelectorAll('[data-skeleton="admin-row"]').length).toBeGreaterThan(0);
  });

  it('creates an event with correctly typed values', async () => {
    const created = makeEvent({ id: 3, code: 'THEA-009', name: 'Hamlet Tonight', category: 'theatre' });
    vi.mocked(api.createEvent).mockResolvedValue(created);
    renderWithProviders(<AdminPage />);
    await rowFor('Arijit Singh Live');

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    await fillEventForm({
      'event code': 'THEA-009',
      name: 'Hamlet Tonight',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      'date and time': '2027-03-10T19:30',
      'ticket price': '750',
      seats: '90',
    });
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(api.createEvent).toHaveBeenCalledWith({
      code: 'THEA-009',
      name: 'Hamlet Tonight',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      startsAt: new Date('2027-03-10T19:30').toISOString(),
      price: 750,
      seatsAvailable: 90,
    });
    expect(await rowFor('Hamlet Tonight')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the form open and shows the server error, e.g. a duplicate code', async () => {
    vi.mocked(api.createEvent).mockRejectedValue(new ApiError('Event code "CONC-001" is already in use', 409));
    renderWithProviders(<AdminPage />);
    await rowFor('Arijit Singh Live');

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    await fillEventForm({
      'event code': 'CONC-001',
      name: 'Copy',
      venue: 'Somewhere',
      'date and time': '2027-03-10T19:30',
      'ticket price': '100',
      seats: '10',
    });
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(/already in use/i);
  });

  it('edits an event from a pre-filled form', async () => {
    vi.mocked(api.updateEvent).mockResolvedValue({ ...arijit, name: 'Arijit Singh: Encore' });
    renderWithProviders(<AdminPage />);

    await userEvent.click(within(await rowFor('Arijit Singh Live')).getByRole('button', { name: /edit/i }));
    expect(within(screen.getByRole('dialog')).getByLabelText(/^event code$/i)).toHaveValue('CONC-001');
    await fillEventForm({ name: 'Arijit Singh: Encore' });
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(api.updateEvent).toHaveBeenCalledWith(1, expect.objectContaining({ name: 'Arijit Singh: Encore', code: 'CONC-001' }));
    expect(await rowFor('Arijit Singh: Encore')).toBeInTheDocument();
  });

  it('adds seats to an event', async () => {
    vi.mocked(api.addSeats).mockResolvedValue({ ...arijit, seatsAvailable: 150 });
    renderWithProviders(<AdminPage />);
    const row = await rowFor('Arijit Singh Live');

    await userEvent.click(within(row).getByRole('button', { name: /add seats/i }));
    await userEvent.type(within(row).getByLabelText(/seats to add/i), '50');
    await userEvent.click(within(row).getByRole('button', { name: /^add$/i }));

    expect(api.addSeats).toHaveBeenCalledWith(1, 50);
    expect(await within(row).findByText(/150 seats/)).toBeInTheDocument();
  });

  it('deletes an event only after confirmation', async () => {
    vi.mocked(api.deleteEvent).mockResolvedValue(undefined);
    renderWithProviders(<AdminPage />);
    const row = await rowFor('IPL Final');

    await userEvent.click(within(row).getByRole('button', { name: /^delete$/i }));
    expect(api.deleteEvent).not.toHaveBeenCalled();
    await userEvent.click(within(row).getByRole('button', { name: /yes, delete/i }));

    expect(api.deleteEvent).toHaveBeenCalledWith(2);
    expect(screen.queryByRole('heading', { name: 'IPL Final' })).not.toBeInTheDocument();
  });
});
