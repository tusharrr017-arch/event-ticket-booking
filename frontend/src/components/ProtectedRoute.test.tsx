import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { loginAs } from '../test/renderWithProviders';

function renderAt(adminOnly = false) {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home page</p>} />
          <Route
            path="/secret"
            element={
              <ProtectedRoute adminOnly={adminOnly}>
                <p>Secret content</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('ProtectedRoute', () => {
  it('sends a logged-out visitor to the login page', () => {
    renderAt();
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows the page to a logged-in user', () => {
    loginAs('USER');
    renderAt();
    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });

  it('sends a normal user away from admin-only pages', () => {
    loginAs('USER');
    renderAt(true);
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets an admin into admin-only pages', () => {
    loginAs('ADMIN');
    renderAt(true);
    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });
});
