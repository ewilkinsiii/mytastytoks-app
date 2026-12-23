import { useSyncExternalStore } from 'react';

/**
 * A counter bumped whenever the recipe list changes, so screens already
 * mounted (Expo Router keeps tabs mounted) refetch instead of showing a stale
 * list after a recipe is added.
 */
let version = 0;
const listeners = new Set<() => void>();

export function bumpContent() {
  version += 1;
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

const snapshot = () => version;

export function useContentVersion() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
