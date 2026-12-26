import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { useAsync } from '@/hooks/use-async';
import { deletePantryItem, listPantry, updatePantryItem } from '@/lib/content';
import { SHOPPING_CATEGORIES } from '@/lib/shopping';
import type { PantryItem } from '@/lib/types';

export default function PantryScreen() {
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setRefresh((n) => n + 1);
    }, []),
  );

  const { data, loading, error } = useAsync(listPantry, [refresh]);
  const items = data ?? [];

  const q = query.trim().toLowerCase();
  const visible = q ? items.filter((i) => i.ingredient.toLowerCase().includes(q)) : items;
  const low = items.filter((i) => i.isLow).length;

  async function toggleLow(item: PantryItem) {
    setBusy(item.id);
    try {
      await updatePantryItem(item.id, { isLow: !item.isLow });
      setRefresh((n) => n + 1);
    } finally {
      setBusy(null);
    }
  }

  async function remove(item: PantryItem) {
    setBusy(item.id);
    try {
      await deletePantryItem(item.id);
      setRefresh((n) => n + 1);
    } finally {
      setBusy(null);
    }
  }

  const grouped = SHOPPING_CATEGORIES.map((category) => ({
    category,
    items: visible.filter((i) => i.category === category),
  })).filter((g) => g.items.length > 0);

  const other = visible.filter(
    (i) => !(SHOPPING_CATEGORIES as readonly string[]).includes(i.category),
  );
  if (other.length) grouped.push({ category: 'other', items: other });

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen options={{ title: 'Pantry' }} />

      <View className="gap-2 px-4 pb-2 pt-3">
        <View className="flex-row gap-2">
          <Link href="/pantry/scan" asChild>
            <Pressable
              accessibilityRole="button"
              testID="pantry-scan"
              className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-3 active:opacity-80">
              <Ionicons name="barcode-outline" size={18} style={{ color: '#fff' }} />
              <Text className="text-sm font-semibold text-white">Scan</Text>
            </Pressable>
          </Link>

          <Link href="/pantry/add" asChild>
            <Pressable
              accessibilityRole="button"
              testID="pantry-add"
              className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-brand py-3 active:opacity-70">
              <Ionicons name="add" size={18} style={{ color: '#E2562B' }} />
              <Text className="text-sm font-semibold text-brand">Add by hand</Text>
            </Pressable>
          </Link>
        </View>

        {items.length > 0 ? (
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search the pantry"
            placeholderTextColor="#9CA3AF"
            autoCorrect={false}
            clearButtonMode="while-editing"
            accessibilityLabel="Search the pantry"
            testID="pantry-search"
            className="rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
          />
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        {loading && !data ? <ActivityIndicator className="mt-10" /> : null}

        {error ? (
          <EmptyState glyph="⚠️" title="Could not load your pantry" body={error.message} />
        ) : null}

        {!loading && !error && items.length === 0 ? (
          <EmptyState
            glyph="🥫"
            title="The pantry is empty"
            body="Scan a barcode or add something by hand, and the app will know what you already have."
          />
        ) : null}

        {items.length > 0 ? (
          <Text className="mb-3 text-xs uppercase tracking-wide text-neutral-400">
            {items.length} {items.length === 1 ? 'item' : 'items'}
            {low > 0 ? ` · ${low} running low` : ''}
          </Text>
        ) : null}

        {q && visible.length === 0 ? (
          <Text className="py-6 text-center text-sm text-neutral-400">Nothing matched that.</Text>
        ) : null}

        {grouped.map((group) => (
          <View key={group.category} className="mb-5">
            <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-400">
              {group.category}
            </Text>

            {group.items.map((item) => (
              <View
                key={item.id}
                className="flex-row items-center gap-3 border-b border-neutral-100 py-2.5 dark:border-neutral-900">
                <Pressable
                  onPress={() => toggleLow(item)}
                  hitSlop={8}
                  disabled={busy === item.id}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: item.isLow }}
                  accessibilityLabel={`${item.ingredient}, ${item.isLow ? 'running low' : 'in stock'}`}
                  testID={`pantry-low-${item.ingredient}`}>
                  <Ionicons
                    name={item.isLow ? 'alert-circle' : 'checkmark-circle-outline'}
                    size={22}
                    style={{ color: item.isLow ? '#E2562B' : '#9CA3AF' }}
                  />
                </Pressable>

                <View className="flex-1">
                  <Text className="text-base text-neutral-900 dark:text-neutral-50">
                    {item.ingredient}
                  </Text>
                  {subtitle(item) ? (
                    <Text className="text-xs text-neutral-400">{subtitle(item)}</Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={() => remove(item)}
                  hitSlop={8}
                  disabled={busy === item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.ingredient}`}
                  testID={`pantry-remove-${item.ingredient}`}>
                  {busy === item.id ? (
                    <ActivityIndicator />
                  ) : (
                    <Ionicons name="close" size={18} style={{ color: '#D1D5DB' }} />
                  )}
                </Pressable>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/** The detail line under an item's name, empty when there is nothing to say. */
function subtitle(item: PantryItem): string {
  return [item.quantity, item.isLow ? 'running low' : null, item.notes]
    .filter(Boolean)
    .join(' · ');
}
