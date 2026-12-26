import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAsync } from '@/hooks/use-async';
import { useVoiceCommands } from '@/hooks/use-voice-commands';
import { getRecipe } from '@/lib/content';
import { useContentVersion } from '@/lib/revalidate';
import { speak, speakAlways, stopSpeaking, useReadAloud } from '@/lib/speak';
import { COMMAND_HELP, type VoiceCommand } from '@/lib/voice-commands';

/**
 * Full-screen, one step at a time, screen held awake.
 *
 * Steps are read aloud when that is switched on, and the same commands the web
 * app understands drive it hands-free.
 */
export default function CookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const version = useContentVersion();
  const { data: recipe, loading } = useAsync(() => getRecipe(id), [id, version]);

  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [showHelp, setShowHelp] = useState(false);
  const { enabled: readAloud, setEnabled: setReadAloud } = useReadAloud();

  const steps = useMemo(() => recipe?.steps ?? [], [recipe]);
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const duration = step?.timerSeconds ?? 0;

  // The timer lives here rather than inside the Timer view, so voice can drive
  // it. Held as an end timestamp so it cannot drift, with the remaining time
  // derived rather than counted down into state.
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [pausedLeft, setPausedLeft] = useState(duration);
  const [now, setNow] = useState(() => Date.now());

  // Resetting during render is React's own pattern for adjusting state when a
  // prop changes, and avoids the cascading render an effect would cause.
  //
  // Tracks the duration as well as the index: the recipe arrives after the
  // first render, so on the opening step the index never changes and a
  // step-only check would leave the timer stuck at zero.
  const [timerFor, setTimerFor] = useState({ index, duration });
  if (timerFor.index !== index || timerFor.duration !== duration) {
    setTimerFor({ index, duration });
    setPausedLeft(duration);
    setEndsAt(null);
  }

  const running = endsAt !== null;
  const left = running ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : pausedLeft;

  useKeepAwake();

  // Read the step when it changes.
  useEffect(() => {
    if (step?.text) speak(step.text);
  }, [step?.text]);

  useEffect(() => {
    if (endsAt === null) return;

    const tick = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endsAt) {
        clearInterval(tick);
        setEndsAt(null);
        setPausedLeft(0);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        speakAlways('Timer finished.');
      }
    }, 250);

    return () => clearInterval(tick);
  }, [endsAt]);

  const startTimer = useCallback(() => {
    setNow(Date.now());
    setEndsAt(Date.now() + Math.max(1, pausedLeft) * 1000);
  }, [pausedLeft]);

  const pauseTimer = useCallback(() => {
    setPausedLeft(left);
    setEndsAt(null);
  }, [left]);

  const resetTimer = useCallback(() => {
    setEndsAt(null);
    setPausedLeft(duration);
  }, [duration]);

  // Stop talking when the screen goes away.
  useEffect(() => stopSpeaking, []);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(i + 1, steps.length - 1));
  }, [steps.length]);

  const goPrevious = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  const toggleDone = useCallback(() => {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [index]);

  const onCommand = (command: VoiceCommand) => {
      switch (command) {
        case 'next':
          if (!isLast) {
            speakAlways('Next step.');
            goNext();
          } else {
            speakAlways('That was the last step.');
          }
          return;
        case 'previous':
          speakAlways('Going back.');
          goPrevious();
          return;
        case 'repeat':
          if (step?.text) speakAlways(step.text);
          return;
        case 'complete':
          toggleDone();
          speakAlways(done.has(index) ? 'Unmarked.' : 'Step marked done.');
          return;
        case 'startTimer':
          if (duration > 0 && pausedLeft > 0) {
            startTimer();
            speakAlways('Timer started.');
          } else {
            speakAlways('This step has no timer.');
          }
          return;
        case 'stopTimer':
          pauseTimer();
          speakAlways('Timer stopped.');
          return;
        case 'pause':
          stopSpeaking();
          pauseTimer();
          return;
        case 'resume':
          if (duration > 0 && left > 0) startTimer();
          if (step?.text) speakAlways(step.text);
          return;
      }
  };

  const voice = useVoiceCommands(onCommand);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-950">
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (!recipe || !step) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-950">
        <Stack.Screen options={{ headerShown: false }} />
        <Text className="text-neutral-400">That recipe could not be found.</Text>
      </View>
    );
  }

  const stepDone = done.has(index);

  return (
    <View className="flex-1 bg-neutral-950" style={{ paddingTop: insets.top }}>
      <Stack.Screen options={{ headerShown: false }} />

      <View className="flex-row items-center justify-between px-4 py-3">
        <Text className="flex-1 pr-3 text-sm text-neutral-400" numberOfLines={1}>
          {recipe.title}
        </Text>

        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => {
              setReadAloud(!readAloud);
              if (readAloud) stopSpeaking();
            }}
            hitSlop={10}
            accessibilityRole="switch"
            accessibilityState={{ checked: readAloud }}
            accessibilityLabel={readAloud ? 'Turn off reading aloud' : 'Read steps aloud'}>
            <Ionicons
              name={readAloud ? 'volume-high' : 'volume-mute'}
              size={22}
              style={{ color: readAloud ? '#E2562B' : '#9BA1A6' }}
            />
          </Pressable>

          <Pressable
            onPress={voice.toggle}
            hitSlop={10}
            accessibilityRole="switch"
            accessibilityState={{ checked: voice.listening }}
            accessibilityLabel={voice.listening ? 'Stop voice commands' : 'Start voice commands'}>
            <Ionicons
              name={voice.listening ? 'mic' : 'mic-off'}
              size={22}
              style={{ color: voice.listening ? '#E2562B' : '#9BA1A6' }}
            />
          </Pressable>

          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close cooking mode">
            <Text className="text-sm font-medium text-neutral-400">Done</Text>
          </Pressable>
        </View>
      </View>

      <ProgressBar current={index + 1} total={steps.length} done={done} />

      {voice.listening ? (
        <Pressable onPress={() => setShowHelp((v) => !v)} className="mx-4 mt-3">
          <View className="flex-row items-center gap-2 rounded-xl bg-neutral-900 px-3 py-2">
            <View className="h-2 w-2 rounded-full bg-brand" />
            <Text className="flex-1 text-xs text-neutral-400" numberOfLines={1}>
              {voice.heard ? `Heard: "${voice.heard}"` : 'Listening — say "next", "repeat", "complete"'}
            </Text>
            <Ionicons
              name={showHelp ? 'chevron-up' : 'chevron-down'}
              size={14}
              style={{ color: '#6B7280' }}
            />
          </View>
        </Pressable>
      ) : null}

      {voice.error ? (
        <Text className="mx-4 mt-2 text-xs text-red-400" accessibilityRole="alert">
          {voice.error}
        </Text>
      ) : null}

      {showHelp && voice.listening ? (
        <View className="mx-4 mt-2 rounded-xl bg-neutral-900 p-3">
          {COMMAND_HELP.map((c) => (
            <View key={c.say} className="flex-row justify-between py-1">
              <Text className="text-xs font-medium text-neutral-200">“{c.say}”</Text>
              <Text className="text-xs text-neutral-500">{c.does}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}>
        <View className="mb-4 flex-row items-center gap-2">
          <Text className="text-sm font-medium uppercase tracking-wide text-brand">
            Step {index + 1} of {steps.length}
          </Text>
          {stepDone ? (
            <Ionicons name="checkmark-circle" size={18} style={{ color: '#22C55E' }} />
          ) : null}
        </View>

        <Text
          className={`text-3xl font-semibold leading-10 ${
            stepDone ? 'text-neutral-500' : 'text-neutral-50'
          }`}>
          {step.text}
        </Text>

        {duration > 0 ? (
          <Timer
            left={left}
            total={duration}
            running={running}
            onStart={startTimer}
            onPause={pauseTimer}
            onReset={resetTimer}
          />
        ) : null}
      </ScrollView>

      <View className="px-6" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
        <Pressable
          onPress={toggleDone}
          accessibilityRole="button"
          className={`mb-3 flex-row items-center justify-center gap-2 rounded-xl border py-3 active:opacity-70 ${
            stepDone ? 'border-green-700 bg-green-950' : 'border-neutral-700'
          }`}>
          <Ionicons
            name={stepDone ? 'checkmark-circle' : 'ellipse-outline'}
            size={18}
            style={{ color: stepDone ? '#22C55E' : '#9BA1A6' }}
          />
          <Text className={`text-sm font-medium ${stepDone ? 'text-green-400' : 'text-neutral-300'}`}>
            {stepDone ? 'Completed' : 'Mark complete'}
          </Text>
        </Pressable>

        <View className="flex-row gap-3">
          <Pressable
            disabled={index === 0}
            onPress={goPrevious}
            accessibilityRole="button"
            className={`flex-1 items-center rounded-xl border border-neutral-700 py-4 ${
              index === 0 ? 'opacity-30' : 'active:opacity-70'
            }`}>
            <Text className="text-base font-medium text-neutral-200">Back</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              if (isLast) {
                stopSpeaking();
                router.back();
              } else {
                goNext();
              }
            }}
            accessibilityRole="button"
            className="flex-[2] items-center rounded-xl bg-brand py-4 active:opacity-80">
            <Text className="text-base font-semibold text-white">
              {isLast ? 'Finish' : 'Next step'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ProgressBar({
  current,
  total,
  done,
}: {
  current: number;
  total: number;
  done: Set<number>;
}) {
  return (
    <View className="mx-4 h-1 flex-row gap-1">
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          className={`h-1 flex-1 rounded-full ${
            done.has(i) ? 'bg-green-600' : i < current ? 'bg-brand' : 'bg-neutral-800'
          }`}
        />
      ))}
    </View>
  );
}

function Timer({
  left,
  total,
  running,
  onStart,
  onPause,
  onReset,
}: {
  left: number;
  total: number;
  running: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}) {
  const finished = left === 0;

  return (
    <View className="mt-10 items-center rounded-2xl border border-neutral-800 p-6">
      <Text
        className={`text-5xl font-light tabular-nums ${
          finished ? 'text-brand' : 'text-neutral-100'
        }`}>
        {format(left)}
      </Text>

      <View className="mt-4 flex-row gap-3">
        <Pressable
          onPress={finished ? onReset : running ? onPause : onStart}
          accessibilityRole="button"
          className="rounded-full bg-neutral-800 px-6 py-2.5 active:opacity-70">
          <Text className="text-sm font-medium text-neutral-100">
            {finished ? 'Reset' : running ? 'Pause' : 'Start'}
          </Text>
        </Pressable>

        {!finished && left !== total ? (
          <Pressable
            onPress={onReset}
            accessibilityRole="button"
            className="rounded-full border border-neutral-700 px-6 py-2.5 active:opacity-70">
            <Text className="text-sm font-medium text-neutral-400">Reset</Text>
          </Pressable>
        ) : null}
      </View>

      {finished ? <Text className="mt-3 text-xs text-neutral-500">Timer finished</Text> : null}
    </View>
  );
}

function format(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
