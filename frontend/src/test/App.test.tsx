import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, THEME_STORAGE_KEY } from '../themes/ThemeProvider';
import { AppRoutes } from '../App';

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('ORQESTRA Phase 1 Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders loading state and then displays live API health data', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith('/api/v1/health/ready')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              status: 'ready',
              application: 'ORQESTRA',
              version: 'v1',
              dependencies: {
                postgres: { status: 'up', latency_ms: 4.2 },
                redis: { status: 'up', latency_ms: 1.1 },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            status: 'ok',
            application: 'ORQESTRA',
            version: 'v1',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    });

    renderApp();

    expect(screen.getByText(/Welcome to ORQESTRA/i)).toBeInTheDocument();
    expect(screen.getByText(/Querying backend health endpoints/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('All Systems Ready')).toBeInTheDocument();
    });

    expect(screen.getAllByText('Connected')).toHaveLength(3);
    expect(screen.getAllByText('Not available yet')).toHaveLength(4);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('renders error state when backend health endpoints fail', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    renderApp();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByText(/Backend API Unavailable/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Network offline/i).length).toBeGreaterThanOrEqual(1);
  });

  it('supports sidebar navigation to planned modules and settings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok', application: 'ORQESTRA', version: 'v1' }), {
        status: 200,
      })
    );

    renderApp();

    fireEvent.click(screen.getByRole('link', { name: 'Model Router' }));
    expect(await screen.findByText(/Model Router is not yet active in Phase 1/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(await screen.findByText('Appearance')).toBeInTheDocument();
  });

  it('changes theme and persists selection across reloads', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok', application: 'ORQESTRA', version: 'v1' }), {
        status: 200,
      })
    );

    const { unmount } = renderApp(['/settings']);
    expect(document.documentElement.getAttribute('data-theme')).toBe('day');

    fireEvent.click(screen.getByRole('button', { name: /^Night$/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('night');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('night');

    unmount();

    // Simulate reload by mounting fresh ThemeProvider
    renderApp(['/settings']);
    expect(document.documentElement.getAttribute('data-theme')).toBe('night');
  });
});
