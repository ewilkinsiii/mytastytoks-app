import { useEffect, useState } from 'react';

type State<T> = { data: T | null; loading: boolean; error: Error | null };

/**
 * Runs an async getter and tracks its state. `deps` works like useEffect's.
 * Results arriving after the inputs changed are discarded.
 */
export function useAsync<T>(getter: () => Promise<T>, deps: readonly unknown[]): State<T> {
  const [state, setState] = useState<State<T>>({ data: null, loading: true, error: null });

  useEffect(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true }));

    getter()
      .then((data) => active && setState({ data, loading: false, error: null }))
      .catch((error: Error) => active && setState({ data: null, loading: false, error }));

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
