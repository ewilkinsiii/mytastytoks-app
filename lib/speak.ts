import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * Reading steps aloud, and the preference that controls it.
 *
 * The preference is stored on the device and defaults to on, since cook mode
 * exists for when your hands are busy.
 */

const KEY = 'mytastytoks.readAloud.v1';

let enabled = true;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

const getEnabled = () => enabled;
const getLoaded = () => loaded;

async function load() {
  if (loaded) return;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw !== null) enabled = raw === 'true';
  } catch {
    // Keep the default.
  }
  loaded = true;
  emit();
}

export function useReadAloud() {
  const value = useSyncExternalStore(subscribe, getEnabled, getEnabled);
  const ready = useSyncExternalStore(subscribe, getLoaded, getLoaded);

  useEffect(() => {
    load();
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    enabled = next;
    emit();
    if (!next) Speech.stop();
    AsyncStorage.setItem(KEY, String(next)).catch(() => {});
  }, []);

  return { enabled: value, setEnabled, ready };
}

/** Reads text aloud, replacing anything already being said. */
export function speak(text: string, options?: { onDone?: () => void }) {
  if (!enabled || !text.trim()) return;
  Speech.stop();
  Speech.speak(text, {
    rate: 0.95,
    onDone: options?.onDone,
    onStopped: options?.onDone,
    onError: options?.onDone,
  });
}

/** Speaks regardless of the preference: used for confirmations the user asked for. */
export function speakAlways(text: string) {
  Speech.stop();
  Speech.speak(text, { rate: 1.0 });
}

export function stopSpeaking() {
  Speech.stop();
}

export async function isSpeaking() {
  return Speech.isSpeakingAsync();
}
