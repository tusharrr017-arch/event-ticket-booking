import { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';

/**
 * Renders a page inside the real auth provider and an in-memory router.
 * Extra routes let tests assert where the user was sent.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', path = '/', extraRoutes = {} as Record<string, ReactElement> } = {},
) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path={path} element={ui} />
          {Object.entries(extraRoutes).map(([p, element]) => (
            <Route key={p} path={p} element={element} />
          ))}
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

export function loginAs(role: 'USER' | 'ADMIN' = 'USER') {
  localStorage.setItem('showtime.token', 'test-token');
  localStorage.setItem(
    'showtime.user',
    JSON.stringify({ id: 1, name: role === 'ADMIN' ? 'Admin' : 'Asha', email: 'a@example.com', role }),
  );
}
