import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { api, ApiError } from '../api/client';
import { RegisterPage } from './RegisterPage';
import { renderWithProviders } from '../test/renderWithProviders';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { ...actual.api, register: vi.fn(), login: vi.fn() } };
});

const fillForm = async (password = 'secret123') => {
  await userEvent.type(screen.getByLabelText(/name/i), 'Asha Verma');
  await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), password);
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
};

describe('RegisterPage', () => {
  it('registers, logs the user in and opens the events page', async () => {
    const user = { id: 1, name: 'Asha Verma', email: 'asha@example.com', role: 'USER' as const };
    vi.mocked(api.register).mockResolvedValue({ user });
    vi.mocked(api.login).mockResolvedValue({ token: 'jwt', user });
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', extraRoutes: { '/': <p>Events home</p> } });

    await fillForm();

    expect(api.register).toHaveBeenCalledWith({ name: 'Asha Verma', email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByText('Events home')).toBeInTheDocument();
  });

  it('blocks a short password before calling the API', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' });

    await fillForm('123');

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 6/i);
    expect(api.register).not.toHaveBeenCalled();
  });

  it('shows the server error, e.g. a taken email', async () => {
    vi.mocked(api.register).mockRejectedValue(new ApiError('An account with this email already exists', 409));
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' });

    await fillForm();

    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i);
  });
});
