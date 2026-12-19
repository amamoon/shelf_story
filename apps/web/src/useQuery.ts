import { useCallback, useEffect, useState } from 'react';
import { gql } from './api';

/** Runs a GraphQL query when the component mounts or its variables change. */
export function useQuery<TData>(query: string, variables?: Record<string, unknown>) {
  const [data, setData] = useState<TData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify(variables ?? {});

  const load = useCallback(() => {
    setError(null);
    return gql<TData>(query, JSON.parse(key))
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [query, key]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, reload: load };
}
