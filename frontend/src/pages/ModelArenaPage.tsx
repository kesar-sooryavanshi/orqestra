import { useState } from 'react';
import { Swords, Play } from 'lucide-react';
import { useGatewayCatalog } from '../hooks/useGatewayCatalog';
import { ApiError, gatewayApi } from '../services/api';
import { ChatCompletionResponse } from '../types/gateway';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  LoadingState,
} from '../components/ui';

interface CandidateResult {
  loading: boolean;
  error: string | null;
  response: ChatCompletionResponse | null;
}

export function ModelArenaPage() {
  const { loading: catalogLoading, error: catalogError, providers, models, reload } =
    useGatewayCatalog();

  const [providerA, setProviderA] = useState('openai');
  const [modelA, setModelA] = useState('gpt-4o-mini');
  const [providerB, setProviderB] = useState('anthropic');
  const [modelB, setModelB] = useState('claude-3-5-haiku-latest');
  const [prompt, setPrompt] = useState('');

  const [resA, setResA] = useState<CandidateResult>({ loading: false, error: null, response: null });
  const [resB, setResB] = useState<CandidateResult>({ loading: false, error: null, response: null });

  const modelsFor = (prov: string) => models.filter((m) => m.provider === prov && m.enabled);

  const runCandidate = async (
    provider: string,
    model: string,
    setter: React.Dispatch<React.SetStateAction<CandidateResult>>
  ) => {
    setter({ loading: true, error: null, response: null });
    try {
      const data = await gatewayApi.chatCompletion({
        provider,
        model,
        messages: [{ role: 'user', content: prompt.trim() }],
      });
      setter({ loading: false, error: null, response: data });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? `${err.errorCategory ? `[${err.errorCategory}] ` : ''}${err.message}`
          : err instanceof Error
          ? err.message
          : 'Request failed';
      setter({ loading: false, error: msg, response: null });
    }
  };

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    await Promise.all([
      runCandidate(providerA, modelA, setResA),
      runCandidate(providerB, modelB, setResB),
    ]);
  };

  const renderCandidatePanel = (
    label: string,
    prov: string,
    setProv: (v: string) => void,
    mod: string,
    setMod: (v: string) => void,
    state: CandidateResult
  ) => {
    const provModels = modelsFor(prov);
    const provMeta = providers.find((p) => p.provider === prov);

    return (
      <Card>
        <CardHeader
          title={label}
          action={
            provMeta && (
              <Badge tone={provMeta.available ? 'success' : 'warning'}>
                {provMeta.available ? 'Configured' : 'Unavailable'}
              </Badge>
            )
          }
        />
        <CardBody className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              aria-label={`${label} provider`}
              value={prov}
              onChange={(e) => {
                const nextProv = e.target.value;
                setProv(nextProv);
                const first = models.find((m) => m.provider === nextProv && m.enabled);
                if (first) setMod(first.model_id);
              }}
              className="h-9 px-2.5 rounded-md text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)]"
            >
              {providers.map((p) => (
                <option key={p.provider} value={p.provider}>
                  {p.display_name} {!p.available ? '(Unavailable)' : ''}
                </option>
              ))}
            </select>

            <select
              aria-label={`${label} model`}
              value={mod}
              onChange={(e) => setMod(e.target.value)}
              className="h-9 px-2.5 rounded-md text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)]"
            >
              {provModels.map((m) => (
                <option key={m.model_id} value={m.model_id}>
                  {m.model_id}
                </option>
              ))}
            </select>
          </div>

          {state.loading ? (
            <LoadingState label={`Calling ${prov} / ${mod}...`} />
          ) : state.error ? (
            <ErrorState title="Model Call Failed" message={state.error} />
          ) : state.response ? (
            <div className="flex flex-col gap-2.5">
              <pre className="m-0 p-3 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-default)] font-mono text-xs whitespace-pre-wrap min-h-[120px]">
                {state.response.content}
              </pre>
              <div className="flex flex-wrap gap-3 text-[11px] font-mono text-[var(--text-secondary)]">
                <span>Latency: {state.response.latency_ms} ms</span>
                <span>Tokens: {state.response.total_tokens ?? '—'}</span>
                <span>
                  Cost:{' '}
                  {state.response.estimated_cost != null
                    ? `$${state.response.estimated_cost.toFixed(6)}`
                    : 'N/A'}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-[var(--text-muted)] py-8 text-center border border-dashed border-[var(--border-default)] rounded-md">
              Awaiting real gateway execution. No mock responses are generated.
            </div>
          )}
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader
          title="Model Arena (Live Gateway)"
          subtitle="Compare real responses from two providers/models side-by-side"
          action={<Swords size={16} className="text-[var(--accent-primary)]" />}
        />
        <CardBody>
          {catalogLoading && providers.length === 0 ? (
            <LoadingState label="Loading provider catalog..." />
          ) : catalogError ? (
            <ErrorState title="Catalog Unavailable" message={catalogError} onRetry={() => void reload()} />
          ) : (
            <form onSubmit={(e) => void handleCompare(e)} className="flex flex-col gap-3">
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter a prompt to send to both selected models..."
                className="w-full p-2.5 rounded-md text-[13px] bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-default)]"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!prompt.trim() || resA.loading || resB.loading}
                >
                  <Play size={13} /> Compare Models
                </Button>
              </div>
            </form>
          )}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {renderCandidatePanel('Candidate A', providerA, setProviderA, modelA, setModelA, resA)}
        {renderCandidatePanel('Candidate B', providerB, setProviderB, modelB, setModelB, resB)}
      </div>
    </div>
  );
}
