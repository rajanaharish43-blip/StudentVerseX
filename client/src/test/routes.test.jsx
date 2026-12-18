import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AuthProvider } from '../contexts/AuthContext';
import IntroSplash from '../components/common/IntroSplash';
import { AppRoutes } from '../App';

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
  API_BASE_URL: '',
}));

function renderAt(route) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[route]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('StudentVerse X routing & protection', () => {
  it('renders the public landing page', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { level: 1, name: /Everything a student needs/i })
    ).toBeInTheDocument();
  });

  it('renders the 404 page for unknown routes', () => {
    renderAt('/does-not-exist');
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText(/Page not found/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected routes to login', async () => {
    renderAt('/app/dashboard');
    expect(await screen.findByText(/Sign in to StudentVerse X/i)).toBeInTheDocument();
  });

  it('shows clear inline email validation error on login for malformed email', () => {
    renderAt('/login');
    const emailInput = screen.getByLabelText(/Email address/i);
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.blur(emailInput);
    expect(screen.getByText(/Enter a valid email format with "@"/i)).toBeInTheDocument();
  });

  it('toggles Remember me preference on login and clears remembered email when unchecked', () => {
    localStorage.setItem('svx-remember-me', '1');
    localStorage.setItem('svx-remembered-email', 'saved.student@nit.edu.in');

    renderAt('/login');
    const emailInput = screen.getByLabelText(/Email address/i);
    const rememberCheckbox = screen.getByLabelText(/Remember me/i);

    expect(emailInput).toHaveValue('saved.student@nit.edu.in');
    expect(rememberCheckbox).toBeChecked();

    fireEvent.click(rememberCheckbox);
    expect(rememberCheckbox).not.toBeChecked();
    expect(localStorage.getItem('svx-remember-me')).toBe('0');
    expect(localStorage.getItem('svx-remembered-email')).toBeNull();
  });

  it('renders intro logo splash and remembers dismissal in sessionStorage', () => {
    sessionStorage.removeItem('svx-intro-seen');
    render(
      <ThemeProvider>
        <IntroSplash />
      </ThemeProvider>
    );
    expect(screen.getByRole('status', { name: /Loading StudentVerse X/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Skip intro/i }));
    expect(sessionStorage.getItem('svx-intro-seen')).toBe('1');
  });
});
