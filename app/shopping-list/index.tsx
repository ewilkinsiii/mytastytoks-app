import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { useAsync } from '@/hooks/use-async';
import {
  addShoppingItem,
  deleteShoppingItem,
  listShoppingItems,
  toggleShoppingItem,
} from '@/lib/content';
import { categorise, SHOPPING_CATEGORIES } from '@/lib/shopping';
import type { ShoppingItem } from '@/lib/types';

export default function ShoppingListScreen() {
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setRefresh((n) => n + 1);
    }, []),
  );

  const { data, loading, error } = useAsync(listShoppingItems, [refresh]);
  const items = data ?? [];
  const outstanding = items.filter((i) => !i.done).length;

  async function toggle(item: ShoppingItem) {
    setBusy(item.id);
    try {
      await toggleShoppingItem(item.id);
      setRefresh((n) => n + 1);
    } finally {
      setBusy(null);
    }
  }

  async function remove(item: ShoppingItem) {
    setBusy(item.id);
    try {
      await deleteShoppingItem(item.id);
      setRefresh((n) => n + 1);
    } finally {
      setBusy(null);
    }
  }

  async function addTyped() {
    const text = draft.trim();
    if (!text || adding) return;
    setAdding(true);
    try {
      await addShoppingItem({ ingredient: text, category: categorise(text) });
      setDraft('');
      setRefresh((n) => n + 1);
    } finally {
      setAdding(false);
    }
  }

  /** Clears the ticked items one by one: see the note below on the API. */
  async function clearDone() {
    const done = items.filter((i) => i.done);
    setBusy('clear');
    try {
      for (const item of done) await deleteShoppingItem(item.id);
      setRefresh((n) => n + 1);
    } finally {
      setBusy(null);
    }
  }

  const grouped = SHOPPING_CATEGORIES.map((category) => ({
    category,
    items: items.filter((i) => i.category === category),
  })).filter((g) => g.items.length > 0);

  const uncategorised = items.filter(
    (i) => !(SHOPPING_CATEGORIES as readonly string[]).includes(i.category),
  );
  if (uncategorised.length) grouped.push({ category: 'other', items: uncategorised });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen
        options={{
          title: 'Shopping list',
          headerRight: () =>
            items.some((i) => i.done) ? (
              <Pressable onPress={clearDone} accessibilityRole="button" hitSlop={8}>
                <Text className="text-sm text-brand">Clear ticked</Text>
              </Pressable>
            ) : null,
        }}
      />

      <View className="flex-row items-center gap-2 px-4 pb-2 pt-3">
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Add an item"
          placeholderTextColor="#9CA3AF"
          onSubmitEditing={addTyped}
          returnKeyType="done"
          accessibilityLabel="Add an item"
          testID="shopping-add-field"
          className="flex-1 rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
        />
        <Pressable
          onPress={addTyped}
          disabled={!draft.trim() || adding}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Add to the list"
          testID="shopping-add-submit">
          <Ionicons
            name="add-circle"
            size={30}
            style={{ color: draft.trim() ? '#E2562B' : '#D1D5DB' }}
          />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        {loading && !data ? <ActivityIndicator className="mt-10" /> : null}

        {error ? (
          <EmptyState glyph="⚠️" title="Could not load your list" body={error.message} />
        ) : null}

        {!loading && !error && items.length === 0 ? (
          <EmptyState
            glyph="🧺"
            title="Nothing on the list"
            body="Add something above, or build a list from a week of your meal plan."
          />
        ) : null}

        {items.length > 0 ? (
          <Text className="mb-3 text-xs uppercase tracking-wide text-neutral-400">
            {outstanding} to buy
            {items.length - outstanding > 0 ? ` · ${items.length - outstanding} ticked` : ''}
          </Text>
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
                  onPress={() => toggle(item)}
                  hitSlop={8}
                  disabled={busy === item.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.done }}
                  accessibilityLabel={item.ingredient}>
                  <Ionicons
                    name={item.done ? 'checkmark-circle' : 'ellipse-outline'}
                    size={22}
                    style={{ color: item.done ? '#22C55E' : '#9CA3AF' }}
                  />
                </Pressable>

                <View className="flex-1">
                  <Text
                    className={`text-base ${
                      item.done
                        ? 'text-neutral-400 line-through'
                        : 'text-neutral-900 dark:text-neutral-50'
                    }`}>
                    {item.ingredient}
                  </Text>
                  {item.quantity ? (
                    <Text className="text-xs text-neutral-400">{item.quantity}</Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={() => remove(item)}
                  hitSlop={8}
                  disabled={busy === item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.ingredient}`}
                  testID={`shopping-remove-${item.ingredient}`}>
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
    </KeyboardAvoidingView>
  );
}
