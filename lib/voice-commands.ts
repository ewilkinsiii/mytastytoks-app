/**
 * The spoken vocabulary, matching the web app's so a habit learned on one
 * works on the other (client/src/components/voice-navigation.tsx).
 */

export type VoiceCommand =
  | 'next'
  | 'previous'
  | 'repeat'
  | 'complete'
  | 'startTimer'
  | 'stopTimer'
  | 'pause'
  | 'resume';

/**
 * Ordered most specific first. "start timer" contains "timer" and "stop timer"
 * contains "stop", so the two-word timer phrases have to be tested before the
 * single words, or they get swallowed.
 */
const PHRASES: { command: VoiceCommand; say: string[] }[] = [
  { command: 'startTimer', say: ['start timer', 'set timer', 'begin timer', 'start the timer'] },
  { command: 'stopTimer', say: ['stop timer', 'cancel timer', 'end timer', 'stop the timer'] },
  { command: 'complete', say: ['mark complete', 'mark done', 'complete', 'done', 'finished'] },
  { command: 'previous', say: ['previous step', 'previous', 'go back', 'last step', 'back'] },
  { command: 'next', say: ['next step', 'next', 'forward', 'proceed'] },
  { command: 'repeat', say: ['repeat step', 'read again', 'say again', 'repeat', 'again'] },
  { command: 'resume', say: ['resume', 'continue', 'carry on'] },
  { command: 'pause', say: ['pause', 'hold', 'wait'] },
];

/** What to show the user. One phrase each, the one most likely to be said. */
export const COMMAND_HELP: { say: string; does: string }[] = [
  { say: 'Next', does: 'Next step' },
  { say: 'Previous', does: 'Previous step' },
  { say: 'Repeat', does: 'Read this step again' },
  { say: 'Complete', does: 'Mark the step done' },
  { say: 'Start timer', does: 'Begin the timer' },
  { say: 'Pause', does: 'Stop reading aloud' },
];

function normalise(transcript: string): string {
  return transcript
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Finds a command in what was heard. Recognisers return whole phrases rather
 * than single words ("ok next step please"), so this matches on containment.
 */
export function matchCommand(transcript: string): VoiceCommand | null {
  const text = normalise(transcript);
  if (!text) return null;

  for (const { command, say } of PHRASES) {
    for (const phrase of say) {
      if (text === phrase || text.includes(phrase)) return command;
    }
  }

  return null;
}

/** Fed to the recogniser so it biases towards these words. */
export const CONTEXTUAL_STRINGS = PHRASES.flatMap((p) => p.say);
