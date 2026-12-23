import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAsync } from '@/hooks/use-async';
import { useContentVersion } from '@/lib/revalidate';
import { getRecipe } from '@/lib/content';

/**
 * Full-screen, one step at a time, screen held awake.
 *
 * This is the screen that makes the app worth installing over the website, and
 * the strongest answer to App Store guideline 4.2 (minimum functionality).
 */
export default function CookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const version = useContentVersion();
  const { data: recipe, loading } = useAsync(() => getRecipe(id), [id, version]);
  const [index, setIndex] = useState(0);

  useKeepAwake();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-950">
        <ActivityIndicator />
      </View>
    );
  }

  if (!recipe) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-950">
        <Text className="text-neutral-400">That recipe could not be found.</Text>
      </View>
    );
  }

  const step = recipe.steps[index];
  const isLast = index === recipe.steps.length - 1;

  return (
    <View className="flex-1 bg-neutral-950" style={{ paddingTop: insets.top }}>
      <Stack.Screen options={{ headerShown: false }} />

      <View className="flex-row items-center justify-between px-4 py-3">
        <Text className="flex-1 pr-4 text-sm text-neutral-400" numberOfLines={1}>
          {recipe.title}
        </Text>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close cooking mode">
          <Text className="text-sm font-medium text-neutral-400">Done</Text>
        </Pressable>
      </View>

      <ProgressBar current={index + 1} total={recipe.steps.length} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}>
        <Text className="mb-4 text-sm font-medium uppercase tracking-wide text-brand">
          Step {index + 1} of {recipe.steps.length}
        </Text>
        <Text className="text-3xl font-semibold leading-10 text-neutral-50">{step.text}</Text>

        {step.timerSeconds ? <Timer key={index} seconds={step.timerSeconds} /> : null}
      </ScrollView>

      <View
        className="flex-row gap-3 px-6"
        style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
        <Pressable
          disabled={index === 0}
          onPress={() => setIndex((i) => i - 1)}
          accessibilityRole="button"
          className={`flex-1 items-center rounded-xl border border-neutral-700 py-4 ${
            index === 0 ? 'opacity-30' : 'active:opacity-70'
          }`}>
          <Text className="text-base font-medium text-neutral-200">Back</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            if (isLast) router.back();
            else setIndex((i) => i + 1);
          }}
          accessibilityRole="button"
          className="flex-[2] items-center rounded-xl bg-brand py-4 active:opacity-80">
          <Text className="text-base font-semibold text-white">
            {isLast ? 'Finish' : 'Next step'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <View className="mx-4 h-1 flex-row gap-1">
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          className={`h-1 flex-1 rounded-full ${i < current ? 'bg-brand' : 'bg-neutral-800'}`}
        />
      ))}
    </View>
  );
}

function Timer({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const fired = useRef(false);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (left === 0 && running && !fired.current) {
      fired.current = true;
      setRunning(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [left, running]);

  const reset = useCallback(() => {
    fired.current = false;
    setLeft(seconds);
    setRunning(false);
  }, [seconds]);

  const done = left === 0;

  return (
    <View className="mt-10 items-center rounded-2xl border border-neutral-800 p-6">
      <Text
        className={`text-5xl font-light tabular-nums ${done ? 'text-brand' : 'text-neutral-100'}`}>
        {format(left)}
      </Text>

      <View className="mt-4 flex-row gap-3">
        <Pressable
          onPress={() => (done ? reset() : setRunning((r) => !r))}
          accessibilityRole="button"
          className="rounded-full bg-neutral-800 px-6 py-2.5 active:opacity-70">
          <Text className="text-sm font-medium text-neutral-100">
            {done ? 'Reset' : running ? 'Pause' : 'Start'}
          </Text>
        </Pressable>

        {!done && left !== seconds ? (
          <Pressable
            onPress={reset}
            accessibilityRole="button"
            className="rounded-full border border-neutral-700 px-6 py-2.5 active:opacity-70">
            <Text className="text-sm font-medium text-neutral-400">Reset</Text>
          </Pressable>
        ) : null}
      </View>

      {done ? <Text className="mt-3 text-xs text-neutral-500">Timer finished</Text> : null}
    </View>
  );
}

function format(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
