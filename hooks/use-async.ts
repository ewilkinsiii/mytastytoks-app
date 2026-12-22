import { useEffect, useState } from 'react';

type State<T> = { data: T | null; loading: boolean; error: Error | null };

/**
 * Runs an async getter and tracks its state. `deps` works like useEffect's.
 *
 * `loading` is derived during render rather than set from inside the effect:
 * a synchronous setState there causes a cascading render, which React's lint
 * rules now reject. Results arriving after the inputs changed are discarded.
 */
export function useAsync<T>(getter: () => Promise<T>, deps: readonly unknown[]): State<T> {
  // A plain derivation, not a hook: the lint rules require literal dep arrays.
  const key = deps.map((d) => String(d)).join('\u0001');
  const [result, setResult] = useState<{ key: string; data: T | null; error: Error | null } | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    getter()
      .then((data) => active && setResult({ key, data, error: null }))
      .catch((error: Error) => active && setResult({ key, data: null, error }));

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Anything from a previous set of inputs counts as still loading.
  const fresh = result && result.key === key ? result : null;
  return { data: fresh?.data ?? null, loading: fresh === null, error: fresh?.error ?? null };
}
