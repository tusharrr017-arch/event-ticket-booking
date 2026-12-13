import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { api, ApiError } from '../api/client';
import { LoginPage } from './LoginPage';
import { renderWithProviders } from '../test/renderWithProviders';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { ...actual.api, login: vi.fn() } };
});

describe('LoginPage', () => {
  it('logs in and sends the user to the events page', async () => {
    vi.mocked(api.login).mockResolvedValue({
      token: 'jwt',
      user: { id: 1, name: 'Asha', email: 'asha@example.com', role: 'USER' },
    });
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: { '/': <p>Events home</p> } });

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(api.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByText('Events home')).toBeInTheDocument();
    expect(localStorage.getItem('showtime.token')).toBe('jwt');
  });

  it('shows the server error message when login fails', async () => {
    vi.mocked(api.login).mockRejectedValue(new ApiError('Invalid email or password', 401));
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
