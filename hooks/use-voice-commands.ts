import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';

import { CONTEXTUAL_STRINGS, matchCommand, type VoiceCommand } from '@/lib/voice-commands';

/**
 * Listens for the cooking commands and calls back when one is heard.
 *
 * Recognisers stop on their own after a pause, so this restarts while the user
 * has listening switched on. The handler is held in a ref so restarting does
 * not depend on the caller memoising it.
 */
export function useVoiceCommands(onCommand: (command: VoiceCommand) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);

  const handler = useRef(onCommand);

  // Assigned in an effect, not during render: effects run before any speech
  // event can arrive, so the latest handler is always the one that is called.
  useEffect(() => {
    handler.current = onCommand;
  }, [onCommand]);

  // Distinguishes "the recogniser timed out" from "the user switched it off".
  const wanted = useRef(false);

  const begin = useCallback(() => {
    ExpoSpeechRecognitionModule.start({
      lang: 'en-US',
      interimResults: false,
      continuous: true,
      contextualStrings: CONTEXTUAL_STRINGS,
      addsPunctuation: false,
    });
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setError('Microphone access is off. Turn it on in Settings to use voice.');
        return;
      }
      wanted.current = true;
      setListening(true);
      begin();
    } catch {
      setError('Could not start listening on this device.');
      setListening(false);
    }
  }, [begin]);

  const stop = useCallback(() => {
    wanted.current = false;
    setListening(false);
    setHeard(null);
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // Already stopped.
    }
  }, []);

  const toggle = useCallback(() => {
    if (wanted.current) stop();
    else start();
  }, [start, stop]);

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results?.[0]?.transcript ?? '';
    if (!transcript) return;

    setHeard(transcript);
    const command = matchCommand(transcript);
    if (command) handler.current(command);
  });

  useSpeechRecognitionEvent('error', (event) => {
    // "no-speech" just means a quiet moment; keep listening.
    if (event.error === 'no-speech' || event.error === 'aborted') return;
    setError(`Voice stopped: ${event.error}`);
    wanted.current = false;
    setListening(false);
  });

  useSpeechRecognitionEvent('end', () => {
    if (wanted.current) begin();
    else setListening(false);
  });

  // Never leave the microphone running after the screen goes away.
  useEffect(() => {
    return () => {
      wanted.current = false;
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // Nothing to stop.
      }
    };
  }, []);

  return { listening, toggle, start, stop, error, heard };
}
