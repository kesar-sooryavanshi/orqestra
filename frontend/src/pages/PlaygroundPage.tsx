import { useEffect, useMemo, useState } from 'react';
import { Play, AlertTriangle, RefreshCw } from 'lucide-react';
import { useGatewayCatalog } from '../hooks/useGatewayCatalog';
import { ApiError, gatewayApi } from '../services/api';
import { ChatCompletionResponse, ChatMessageInput } from '../types/gateway';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  Input,
  LoadingState,
} from '../components/ui';

export function PlaygroundPage() {
  const { loading: catalogLoading, error: catalogError, providers, models, reload } =
    useGatewayCatalog();

  const [selectedProvider, setSelectedProvider] = useState<string>('openai');
  const [selectedModel, setSelectedModel] = useState<string>('gpt-4o-mini');
  const [systemPrompt, setSystemPrompt] = useState<string>(
    'You are a concise AI infrastructure assistant.'
  );
  const [userPrompt, setUserPrompt] = useState<string>('');
  const [temperature, setTemperature] = useState<number>(0.2);
  const [maxTokens, setMaxTokens] = useState<number>(512);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [response, setResponse] = useState<ChatCompletionResponse | null>(null);

  const providerModels = useMemo(
    () => models.filter((m) => m.provider === selectedProvider && m.enabled),
    [models, selectedProvider]
  );

  useEffect(() => {
    if (providerModels.length > 0 && !providerModels.some((m) => m.model_id === selectedModel)) {
      setSelectedModel(providerModels[0].model_id);
    }
  }, [providerModels, selectedModel]);

  const activeProviderMeta = providers.find((p) => p.provider === selectedProvider);
  const activeModelMeta = providerModels.find((m) => m.model_id === selectedModel);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userPrompt.trim()) return;

    setSubmitting(true);
    setRequestError(null);
    setResponse(null);

    const messages: ChatMessageInput[] = [];
    if (systemPrompt.trim()) {
      messages.push({ role: 'system', content: systemPrompt.trim() });
    }
    messages.push({ role: 'user', content: userPrompt.trim() });

    try {
      const res = await gatewayApi.chatCompletion({
        provider: selectedProvider,
        model: selectedModel,
        messages,
        temperature,
        max_tokens: maxTokens,
      });
      setResponse(res);
    } catch (err) {
      if (err instanceof ApiError) {
        const prefix = err.errorCategory ? `[${err.errorCategory}] ` : '';
        setRequestError(`${prefix}${err.message}`);
      } else {
        setRequestError(err instanceof Error ? err.message : 'Gateway request failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader
          title="Multi-LLM Gateway Playground"
          subtitle="Execute real requests against POST /api/v1/chat/completions across configured providers"
          action={
            <Button size="sm" onClick={() => void reload()} disabled={catalogLoading}>
              <RefreshCw size={13} className={catalogLoading ? 'animate-spin' : ''} />
              Refresh Providers
            </Button>
          }
        />
        <CardBody>
          {catalogLoading && providers.length === 0 ? (
            <LoadingState label="Loading provider availability and model registry..." />
          ) : catalogError ? (
            <ErrorState
              title="Gateway Catalog Unavailable"
              message={catalogError}
              onRetry={() => void reload()}
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {providers.map((p) => (
                <Badge key={p.provider} tone={p.available ? 'success' : 'warning'}>
                  <span>{p.display_name}</span>
                  <span>· {p.available ? 'Configured' : 'Unavailable (missing key)'}</span>
                </Badge>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Prompt & Response */}
        <form onSubmit={(e) => void handleSubmit(e)} className="lg:col-span-2 flex flex-col gap-5">
          <Card>
            <CardHeader
              title="Prompt Composer"
              action={
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submitting || !userPrompt.trim()}
                >
                  <Play size={13} />
                  {submitting ? 'Sending...' : 'Send Request'}
                </Button>
              }
            />
            <CardBody className="flex flex-col gap-4">
              {activeProviderMeta && !activeProviderMeta.available && (
                <div className="flex items-center gap-2 p-3 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-xs text-[var(--status-warning)]">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>
                    {activeProviderMeta.reason ||
                      `${activeProviderMeta.display_name} is currently unavailable.`}
                  </span>
                </div>
              )}

              <div>
                <label
                  htmlFor="pg-system-prompt"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  System Instruction (optional)
                </label>
                <textarea
                  id="pg-system-prompt"
                  rows={2}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  className="w-full p-2.5 rounded-md text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)]"
                />
              </div>

              <div>
                <label
                  htmlFor="pg-user-prompt"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  User Prompt
                </label>
                <textarea
                  id="pg-user-prompt"
                  rows={4}
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                  placeholder="Enter a prompt to send to the selected provider..."
                  className="w-full p-2.5 rounded-md text-[13px] bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)]"
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Gateway Response"
              action={
                response ? (
                  <Badge tone="success">{response.finish_reason ?? 'completed'}</Badge>
                ) : null
              }
            />
            <CardBody>
              {submitting ? (
                <LoadingState label={`Waiting for ${selectedProvider} / ${selectedModel}...`} />
              ) : requestError ? (
                <ErrorState title="Gateway Request Failed" message={requestError} />
              ) : response ? (
                <div className="flex flex-col gap-4">
                  <pre className="m-0 p-3.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-default)] font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)]">
                    {response.content}
                  </pre>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                      <div className="text-[var(--text-secondary)]">Latency</div>
                      <div className="font-mono font-semibold mt-0.5">{response.latency_ms} ms</div>
                    </div>
                    <div className="p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                      <div className="text-[var(--text-secondary)]">Input / Output</div>
                      <div className="font-mono font-semibold mt-0.5">
                        {response.input_tokens ?? '—'} / {response.output_tokens ?? '—'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                      <div className="text-[var(--text-secondary)]">Total Tokens</div>
                      <div className="font-mono font-semibold mt-0.5">
                        {response.total_tokens ?? 'Not provided'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                      <div className="text-[var(--text-secondary)]">Estimated Cost</div>
                      <div className="font-mono font-semibold mt-0.5">
                        {response.estimated_cost != null
                          ? `$${response.estimated_cost.toFixed(6)}`
                          : 'Not available'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[var(--text-muted)] py-6 text-center">
                  Submit a prompt to inspect the normalized gateway response, token usage, latency,
                  and estimated cost.
                </div>
              )}
            </CardBody>
          </Card>
        </form>

        {/* Provider & Model Parameters */}
        <Card className="self-start">
          <CardHeader title="Provider & Parameters" />
          <CardBody className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="pg-provider"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                Provider
              </label>
              <select
                id="pg-provider"
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="w-full h-9 px-3 rounded-md text-[13px] bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)]"
              >
                {(providers.length > 0
                  ? providers
                  : [
                      { provider: 'openai', display_name: 'OpenAI', available: false },
                      { provider: 'anthropic', display_name: 'Anthropic Claude', available: false },
                      { provider: 'gemini', display_name: 'Google Gemini', available: false },
                      { provider: 'ollama', display_name: 'Ollama (Local)', available: true },
                    ]
                ).map((p) => (
                  <option key={p.provider} value={p.provider}>
                    {p.display_name} {!p.available ? '(Unavailable)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pg-model"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                Model
              </label>
              <select
                id="pg-model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full h-9 px-3 rounded-md text-[13px] bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)] font-mono"
              >
                {providerModels.map((m) => (
                  <option key={m.model_id} value={m.model_id}>
                    {m.display_name} ({m.model_id})
                  </option>
                ))}
              </select>
              {activeModelMeta && (
                <div className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                  Context: {activeModelMeta.context_window?.toLocaleString() ?? 'Unknown'} · Pricing:{' '}
                  {activeModelMeta.input_price_per_1m_usd != null
                    ? `$${activeModelMeta.input_price_per_1m_usd}/1M in`
                    : 'Not applicable / unknown'}
                </div>
              )}
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="pg-temperature" className="font-semibold text-[var(--text-secondary)]">
                  Temperature
                </label>
                <span className="font-mono">{temperature.toFixed(2)}</span>
              </div>
              <input
                id="pg-temperature"
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="pg-max-tokens"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                Max Tokens
              </label>
              <Input
                id="pg-max-tokens"
                type="number"
                min={1}
                max={32768}
                value={maxTokens}
                onChange={(e) => setMaxTokens(Number(e.target.value))}
                className="font-mono"
              />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
