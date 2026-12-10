import { useCallback, useEffect, useState } from 'react';
import { gatewayApi } from '../services/api';
import { ModelDefinition, ProviderStatus } from '../types/gateway';

export function useGatewayCatalog() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [models, setModels] = useState<ModelDefinition[]>([]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await gatewayApi.getModels();
      setProviders(data.providers);
      setModels(data.models);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load gateway model catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { loading, error, providers, models, reload };
}
