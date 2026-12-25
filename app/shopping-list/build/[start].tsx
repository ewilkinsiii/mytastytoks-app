import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { useAsync } from '@/hooks/use-async';
import { addShoppingItem, listCalendar } from '@/lib/content';
import { addDays, fromKey, toKey, weekLabel } from '@/lib/dates';
import { buildShoppingList, SHOPPING_CATEGORIES } from '@/lib/shopping';

/**
 * Previews what a week of planned meals would add to the shopping list.
 *
 * Shown before anything is written: a week can easily come to forty lines, and
 * most people already have the salt.
 */
export default function BuildListScreen() {
  const { start } = useLocalSearchParams<{ start: string }>();
  const router = useRouter();

  const weekStart = fromKey(start);
  const end = toKey(addDays(weekStart, 6));

  const { data, loading, error } = useAsync(() => listCalendar(start, end), [start, end]);

  const drafts = useMemo(() => buildShoppingList(data ?? []), [data]);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);

  const chosen = drafts.filter((d) => !skipped.has(d.key));

  function toggle(key: string) {
    setSkipped((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function add() {
    if (busy || chosen.length === 0) return;
    setBusy(true);
    setFailed(null);
    setProgress(0);

    try {
      // One POST per line: the API has no bulk endpoint. Sequential, so a
      // long list cannot open forty sockets at once.
      for (const item of chosen) {
        await addShoppingItem({
          ingredient: item.ingredient,
          quantity: item.quantity,
          category: item.category,
          fromRecipeId: item.fromRecipeId,
          notes: item.sources.length ? `For ${item.sources.join(', ')}` : undefined,
        });
        setProgress((n) => n + 1);
      }
      router.replace('/shopping-list');
    } catch (e) {
      setFailed(
        `${e instanceof Error ? e.message : 'Something went wrong'}. ${progress} of ${chosen.length} were added.`,
      );
      setBusy(false);
    }
  }

  const grouped = SHOPPING_CATEGORIES.map((category) => ({
    category,
    items: drafts.filter((d) => d.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen options={{ title: 'Build a list' }} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Text className="text-xl font-bold text-neutral-900 dark:text-neutral-50">
          {weekLabel(weekStart)}
        </Text>
        <Text className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Everything your planned meals need, combined. Quantities are scaled to the servings you
          planned. Tap anything you already have to leave it out.
        </Text>

        {loading ? <ActivityIndicator className="mt-10" /> : null}

        {error ? (
          <EmptyState glyph="⚠️" title="Could not read your plan" body={error.message} />
        ) : null}

        {!loading && !error && drafts.length === 0 ? (
          <EmptyState
            glyph="🗓️"
            title="Nothing planned this week"
            body="Add some meals to the calendar and the list builds itself."
          />
        ) : null}

        {grouped.map((group) => (
          <View key={group.category} className="mt-6">
            <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-400">
              {group.category}
            </Text>

            {group.items.map((item) => {
              const off = skipped.has(item.key);

              return (
                <Pressable
                  key={item.key}
                  onPress={() => toggle(item.key)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !off }}
                  accessibilityLabel={item.ingredient}
                  className="flex-row items-center gap-3 border-b border-neutral-100 py-2.5 active:opacity-70 dark:border-neutral-900">
                  <Ionicons
                    name={off ? 'square-outline' : 'checkbox'}
                    size={21}
                    style={{ color: off ? '#D1D5DB' : '#E2562B' }}
                  />

                  <View className="flex-1">
                    <Text
                      className={`text-base ${
                        off ? 'text-neutral-400' : 'text-neutral-900 dark:text-neutral-50'
                      }`}>
                      {item.ingredient}
                      {item.quantity ? (
                        <Text className="text-neutral-400">  {item.quantity}</Text>
                      ) : null}
                    </Text>
                    <Text className="text-xs text-neutral-400" numberOfLines={1}>
                      {item.sources.join(', ')}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}

        {failed ? (
          <Text className="mt-4 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
            {failed}
          </Text>
        ) : null}
      </ScrollView>

      {drafts.length > 0 ? (
        <View className="absolute inset-x-0 bottom-0 border-t border-neutral-100 bg-white p-4 dark:border-neutral-900 dark:bg-neutral-950">
          <Pressable
            onPress={add}
            disabled={busy || chosen.length === 0}
            accessibilityRole="button"
            className={`flex-row items-center justify-center gap-2 rounded-xl bg-brand py-4 ${
              busy || chosen.length === 0 ? 'opacity-40' : 'active:opacity-80'
            }`}>
            {busy ? <ActivityIndicator color="#fff" /> : null}
            <Text className="text-base font-semibold text-white">
              {busy
                ? `Adding ${progress} of ${chosen.length}…`
                : `Add ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'}`}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
