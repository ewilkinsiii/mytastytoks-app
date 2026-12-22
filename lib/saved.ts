/**
 * Saved recipes, stored on the device.
 *
 * Deliberately local-only for now. When accounts exist, keep this API and make
 * the implementation write through to the backend, so the screens never change.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'mytastytoks.saved.v1';

/** Module-level subscribers, so every mounted screen updates on a toggle. */
let cache: string[] | null = null;
const listeners = new Set<(ids: string[]) => void>();

function emit(ids: string[]) {
  cache = ids;
  for (const fn of listeners) fn(ids);
}

async function read(): Promise<string[]> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

async function write(ids: string[]) {
  emit(ids);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Storage failures are not worth interrupting cooking over.
  }
}

export async function toggleSaved(id: string): Promise<boolean> {
  const ids = await read();
  const isSaved = ids.includes(id);
  // Newest first, so the Saved tab reads as a history.
  await write(isSaved ? ids.filter((x) => x !== id) : [id, ...ids]);
  return !isSaved;
}

/** Every saved id, newest first. */
export function useSavedIds() {
  const [ids, setIds] = useState<string[] | null>(cache);

  useEffect(() => {
    let active = true;
    listeners.add(setIds);
    read().then((v) => {
      if (active) setIds(v);
    });
    return () => {
      active = false;
      listeners.delete(setIds);
    };
  }, []);

  return { ids: ids ?? [], loading: ids === null };
}

/** Saved state for one recipe, plus a toggle. */
export function useSaved(id: string) {
  const { ids, loading } = useSavedIds();
  const toggle = useCallback(() => toggleSaved(id), [id]);
  return { saved: ids.includes(id), toggle, loading };
}
