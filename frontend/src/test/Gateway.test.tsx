import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../themes/ThemeProvider';
import { AppRoutes } from '../App';

function renderGatewayRoute(route: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('ORQESTRA Phase 4 Multi-LLM Gateway UI', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads provider availability and submits a real gateway request in Playground', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = String(input);
      if (url.endsWith('/api/v1/models')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              providers: [
                {
                  provider: 'openai',
                  display_name: 'OpenAI',
                  available: true,
                  requires_api_key: true,
                  configured: true,
                  reason: null,
                },
                {
                  provider: 'anthropic',
                  display_name: 'Anthropic Claude',
                  available: false,
                  requires_api_key: true,
                  configured: false,
                  reason: 'Missing ANTHROPIC API key in backend environment',
                },
              ],
              models: [
                {
                  provider: 'openai',
                  model_id: 'gpt-4o-mini',
                  display_name: 'GPT-4o mini',
                  input_price_per_1m_usd: 0.15,
                  output_price_per_1m_usd: 0.6,
                  pricing_updated_at: '2026-12-01T00:00:00Z',
                  context_window: 128000,
                  capabilities: ['chat'],
                  enabled: true,
                  provider_available: true,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }

      if (url.endsWith('/api/v1/chat/completions') && init?.method === 'POST') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              request_id: 'req_ui_123',
              provider: 'openai',
              model: 'gpt-4o-mini',
              content: 'Real gateway output',
              input_tokens: 12,
              output_tokens: 6,
              total_tokens: 18,
              estimated_cost: 0.000005,
              latency_ms: 142.5,
              finish_reason: 'stop',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }

      return Promise.resolve(new Response('{}', { status: 404 }));
    });

    renderGatewayRoute('/playground');

    await waitFor(() => {
      expect(screen.getByText(/Anthropic Claude/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Unavailable \(missing key\)/i)).toBeInTheDocument();

    const textarea = screen.getByPlaceholderText(/Enter a prompt to send/i);
    fireEvent.change(textarea, { target: { value: 'Test prompt' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Request/i }));

    await waitFor(() => {
      expect(screen.getByText('Real gateway output')).toBeInTheDocument();
    });
    expect(screen.getByText('142.5 ms')).toBeInTheDocument();
    expect(screen.getByText('18')).toBeInTheDocument();
  });
});
