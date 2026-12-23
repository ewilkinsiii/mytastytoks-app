/**
 * Saved recipes.
 *
 * Backed by the API's bookmarks when EXPO_PUBLIC_API_URL is set, so saving
 * follows the account across devices and matches the website. Falls back to
 * device storage when running on the bundled sample recipes.
 *
 * Screens use the same hooks either way.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import {
  getRecipes,
  listBookmarks,
  setBookmarked,
  USING_SAMPLE_CONTENT,
} from '@/lib/content';
import type { Recipe } from '@/lib/types';

const KEY = 'mytastytoks.saved.v1';

type Store = {
  ids: string[];
  loaded: boolean;
  /** Bumped on every change so lists refetch. */
  version: number;
};

let store: Store = { ids: [], loaded: false, version: 0 };
let loading: Promise<void> | null = null;
const listeners = new Set<(s: Store) => void>();

function emit(next: Partial<Store>) {
  store = { ...store, ...next };
  for (const fn of listeners) fn(store);
}

/** Loads once per app run; callers after the first await the same promise. */
function ensureLoaded(): Promise<void> {
  if (store.loaded) return Promise.resolve();
  if (loading) return loading;

  loading = (async () => {
    try {
      if (USING_SAMPLE_CONTENT) {
        const raw = await AsyncStorage.getItem(KEY);
        emit({ ids: raw ? (JSON.parse(raw) as string[]) : [], loaded: true });
      } else {
        const recipes = await listBookmarks();
        emit({ ids: recipes.map((r) => r.id), loaded: true });
      }
    } catch {
      // Treat an unreachable server as "nothing saved yet" rather than failing
      // the whole screen; the next toggle or refetch will correct it.
      emit({ ids: [], loaded: true });
    } finally {
      loading = null;
    }
  })();

  return loading;
}

async function persistLocal(ids: string[]) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Non-fatal: the list is still correct for this session.
  }
}

/**
 * Flips the saved state, updating the UI first and rolling back if the server
 * rejects it. Returns the state it settled on.
 */
export async function toggleSaved(id: string): Promise<boolean> {
  await ensureLoaded();

  const before = store.ids;
  const wasSaved = before.includes(id);
  const after = wasSaved ? before.filter((x) => x !== id) : [id, ...before];

  emit({ ids: after, version: store.version + 1 });

  try {
    if (USING_SAMPLE_CONTENT) await persistLocal(after);
    else await setBookmarked(id, !wasSaved);
    return !wasSaved;
  } catch (e) {
    emit({ ids: before, version: store.version + 1 });
    throw e;
  }
}

function useStore() {
  const [snapshot, setSnapshot] = useState(store);

  useEffect(() => {
    listeners.add(setSnapshot);
    ensureLoaded();
    return () => {
      listeners.delete(setSnapshot);
    };
  }, []);

  return snapshot;
}

/** Every saved id, newest first. */
export function useSavedIds() {
  const { ids, loaded } = useStore();
  return { ids, loading: !loaded };
}

/** Saved state for one recipe, plus a toggle. */
export function useSaved(id: string) {
  const { ids, loaded } = useStore();
  const toggle = useCallback(() => toggleSaved(id), [id]);
  return { saved: ids.includes(id), toggle, loading: !loaded };
}

/**
 * The saved recipes themselves. Against the API this is one request that
 * returns full rows; on sample content it resolves ids against the seed.
 */
export function useSavedRecipes() {
  const { ids, loaded, version } = useStore();
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const idsKey = ids.join(',');

  useEffect(() => {
    if (!loaded) return;
    let active = true;

    const run = USING_SAMPLE_CONTENT ? getRecipes(ids) : listBookmarks();
    run
      .then((r) => active && (setRecipes(r), setError(null)))
      .catch((e: Error) => active && (setRecipes([]), setError(e)));

    return () => {
      active = false;
    };
    // idsKey keeps the sample path in step; version covers server toggles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, version, idsKey]);

  return { recipes: recipes ?? [], loading: !loaded || recipes === null, error };
}
