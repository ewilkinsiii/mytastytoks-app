import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { useAsync } from '@/hooks/use-async';
import { deleteCalendarEntry, listCalendar, MEAL_TYPES, USING_SAMPLE_CONTENT } from '@/lib/content';
import {
  addDays,
  dayLabel,
  dayNumber,
  isToday,
  startOfWeek,
  toKey,
  weekDays,
  weekLabel,
} from '@/lib/dates';
import type { CalendarEntry, MealType } from '@/lib/types';

/**
 * A week at a time. A month grid leaves no room for what is actually planned,
 * and a week is the unit people shop and cook in.
 */
export function MealCalendar() {
  const router = useRouter();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [refresh, setRefresh] = useState(0);
  const [removing, setRemoving] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setRefresh((n) => n + 1);
    }, []),
  );

  const days = weekDays(weekStart);
  const start = toKey(days[0]);
  const end = toKey(days[6]);

  const { data, loading, error } = useAsync(
    () => (USING_SAMPLE_CONTENT ? Promise.resolve([] as CalendarEntry[]) : listCalendar(start, end)),
    [start, end, refresh],
  );

  const byDate = new Map<string, CalendarEntry[]>();
  for (const entry of data ?? []) {
    const list = byDate.get(entry.date) ?? [];
    list.push(entry);
    byDate.set(entry.date, list);
  }

  async function remove(entry: CalendarEntry) {
    const name = entry.recipe?.title ?? entry.meal?.title ?? 'this';
    const yes = await ask('Remove from the plan?', `"${name}" stays in your recipes.`);
    if (!yes) return;

    setRemoving(entry.id);
    try {
      await deleteCalendarEntry(entry.id);
      setRefresh((n) => n + 1);
    } catch (e) {
      Alert.alert('Could not remove it', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setRemoving(null);
    }
  }

  return (
    <View className="flex-1">
      <View className="flex-row items-center justify-between px-4 pb-3">
        <Pressable
          onPress={() => setWeekStart((w) => addDays(w, -7))}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          testID="meals-week-previous">
          <Ionicons name="chevron-back" size={22} style={{ color: '#9BA1A6' }} />
        </Pressable>

        <Pressable onPress={() => setWeekStart(startOfWeek(new Date()))} accessibilityRole="button">
          <Text
            testID="meals-week-label"
            className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
            {weekLabel(weekStart)}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setWeekStart((w) => addDays(w, 7))}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Next week"
          testID="meals-week-next">
          <Ionicons name="chevron-forward" size={22} style={{ color: '#9BA1A6' }} />
        </Pressable>
      </View>

      {(data?.length ?? 0) > 0 ? (
        <Link href={{ pathname: '/shopping-list/build/[start]', params: { start } }} asChild>
          <Pressable
            accessibilityRole="button"
            className="mx-4 mb-3 flex-row items-center justify-center gap-2 rounded-xl border border-brand py-2.5 active:opacity-70">
            <Ionicons name="basket-outline" size={17} style={{ color: '#E2562B' }} />
            <Text className="text-sm font-semibold text-brand">Build a shopping list</Text>
          </Pressable>
        </Link>
      ) : null}

      {error ? (
        <Text className="px-4 pb-2 text-sm text-red-600 dark:text-red-400">{error.message}</Text>
      ) : null}

      {USING_SAMPLE_CONTENT ? (
        <Text className="px-4 pb-2 text-xs text-neutral-400">
          Planning needs an account. Sign in to schedule meals.
        </Text>
      ) : null}

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}>
        {loading && !data ? <ActivityIndicator className="mt-10" /> : null}

        {days.map((day) => {
          const key = toKey(day);
          const entries = byDate.get(key) ?? [];
          const today = isToday(day);

          return (
            <View key={key} className="mb-3">
              <View className="mb-1.5 flex-row items-center justify-between">
                <View className="flex-row items-baseline gap-2">
                  <Text
                    className={`text-sm font-semibold ${
                      today ? 'text-brand' : 'text-neutral-900 dark:text-neutral-50'
                    }`}>
                    {dayLabel(day)} {dayNumber(day)}
                  </Text>
                  {today ? <Text className="text-xs text-brand">today</Text> : null}
                </View>

                <Link href={{ pathname: '/calendar/add/[date]', params: { date: key } }} asChild>
                  <Pressable
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Plan something for ${dayLabel(day)} ${dayNumber(day)}`}>
                    <Ionicons name="add-circle-outline" size={20} style={{ color: '#E2562B' }} />
                  </Pressable>
                </Link>
              </View>

              {entries.length === 0 ? (
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/calendar/add/[date]', params: { date: key } })
                  }
                  accessibilityRole="button"
                  className="rounded-xl border border-dashed border-neutral-200 py-3 active:opacity-70 dark:border-neutral-800">
                  <Text className="text-center text-xs text-neutral-400">Nothing planned</Text>
                </Pressable>
              ) : (
                sortByMealType(entries).map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    busy={removing === entry.id}
                    onRemove={() => remove(entry)}
                  />
                ))
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function EntryRow({
  entry,
  busy,
  onRemove,
}: {
  entry: CalendarEntry;
  busy: boolean;
  onRemove: () => void;
}) {
  const title = entry.recipe?.title ?? entry.meal?.title ?? 'Untitled';
  const isMenu = Boolean(entry.meal);
  const target = entry.recipe
    ? ({ pathname: '/recipe/[id]', params: { id: entry.recipe.id } } as const)
    : ({ pathname: '/meal/[id]', params: { id: entry.meal?.id ?? '' } } as const);

  return (
    <View className="mb-1.5 flex-row items-center gap-2 rounded-xl bg-neutral-50 px-3 py-2.5 dark:bg-neutral-900">
      <Text className="w-16 text-xs capitalize text-neutral-400">{entry.mealType}</Text>

      <Link href={target} asChild>
        <Pressable className="flex-1 active:opacity-70">
          <Text
            className="text-sm font-medium text-neutral-900 dark:text-neutral-50"
            numberOfLines={1}>
            {title}
          </Text>
          <Text className="text-xs text-neutral-400">
            {isMenu ? 'Menu · ' : ''}
            {entry.servings} {entry.servings === 1 ? 'serving' : 'servings'}
            {entry.notes ? ` · ${entry.notes}` : ''}
          </Text>
        </Pressable>
      </Link>

      <Pressable
        onPress={onRemove}
        hitSlop={8}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${title} from the plan`}>
        {busy ? (
          <ActivityIndicator />
        ) : (
          <Ionicons name="close-circle" size={18} style={{ color: '#9CA3AF' }} />
        )}
      </Pressable>
    </View>
  );
}

/** Breakfast before dinner, whatever order the API returned them in. */
function sortByMealType(entries: CalendarEntry[]): CalendarEntry[] {
  const rank = (t: MealType) => MEAL_TYPES.indexOf(t);
  return [...entries].sort((a, b) => rank(a.mealType) - rank(b.mealType));
}

function ask(title: string, body: string) {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`));
  }
  return new Promise<boolean>((resolve) => {
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Remove', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
